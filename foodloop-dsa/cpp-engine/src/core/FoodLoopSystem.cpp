#include "../../include/core/FoodLoopSystem.hpp"
#include "../../include/core/ScoringEngine.hpp"
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iomanip>
#include <sstream>
#include <stdexcept>

namespace foodloop::core {

namespace {

std::string sanitizeCsv(const std::string& s) {
    std::string out;
    out.reserve(s.size());
    for (char c : s) {
        if (c == '|' || c == '\n' || c == '\r') {
            out.push_back(' ');
        } else {
            out.push_back(c);
        }
    }
    return out;
}

dsa::DynamicArray<std::string> splitPipeLine(const std::string& line) {
    dsa::DynamicArray<std::string> parts;
    std::string token;
    std::istringstream ss(line);
    while (std::getline(ss, token, '|')) {
        parts.pushBack(token);
    }
    // Handle trailing empty field if line ends with '|'
    if (!line.empty() && line.back() == '|') {
        parts.pushBack("");
    }
    return parts;
}


// Strict numeric parsing: the whole token must be a number, otherwise the row is corrupt.
int parseInt(const std::string& s) {
    try {
        size_t pos = 0;
        int v = std::stoi(s, &pos);
        if (pos == s.size()) return v;
    } catch (const std::exception&) {
    }
    throw std::runtime_error("invalid integer '" + s + "'");
}

double parseDouble(const std::string& s) {
    try {
        size_t pos = 0;
        double v = std::stod(s, &pos);
        if (pos == s.size()) return v;
    } catch (const std::exception&) {
    }
    throw std::runtime_error("invalid number '" + s + "'");
}

// Reads a pipe-delimited file row by row. A missing file is treated as "no rows"
// (older data folders may not have every table); a malformed row aborts the load
// with a precise "file + line" message instead of crashing the process.
template <typename Handler>
bool readPipeRows(const std::string& path, const char* label, std::string* errorOut, Handler handle) {
    std::ifstream in(path);
    if (!in) {
        return true;
    }
    std::string line;
    int lineNo = 0;
    while (std::getline(in, line)) {
        ++lineNo;
        if (!line.empty() && line.back() == '\r') {
            line.pop_back();
        }
        if (line.empty()) {
            continue;
        }
        try {
            handle(splitPipeLine(line));
        } catch (const std::exception& e) {
            if (errorOut) {
                *errorOut = std::string("Corrupted ") + label + " at line " +
                            std::to_string(lineNo) + ": " + e.what();
            }
            return false;
        }
    }
    return true;
}

// Writes via a temporary file + rename so a crash or full disk can never leave a
// truncated CSV behind (rename replaces the target atomically on the same volume).
bool writeFileAtomic(const std::string& path, const std::string& content, std::string* errorOut) {
    const std::string tmpPath = path + ".tmp";
    {
        std::ofstream out(tmpPath, std::ios::binary | std::ios::trunc);
        if (!out) {
            if (errorOut) *errorOut = "Failed writing " + path;
            return false;
        }
        out << content;
        out.flush();
        if (!out) {
            if (errorOut) *errorOut = "Failed writing " + path + " (disk full or read-only?)";
            std::error_code ignored;
            std::filesystem::remove(tmpPath, ignored);
            return false;
        }
    }
    std::error_code ec;
    std::filesystem::rename(tmpPath, path, ec);
    if (ec) {
        if (errorOut) *errorOut = "Failed replacing " + path + ": " + ec.message();
        std::error_code ignored;
        std::filesystem::remove(tmpPath, ignored);
        return false;
    }
    return true;
}

}  // namespace

// Ids are handed out in increasing order and records are only appended, so every
// array is already sorted by id and lookups can use Binary Search: O(log n).
namespace {
template <typename Array, typename IdOf>
int binaryFindById(const Array& arr, int id, IdOf idOf) {
    int low = 0, high = arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        int midId = idOf(arr[mid]);
        if (midId == id) return mid;
        if (midId < id) low = mid + 1; else high = mid - 1;
    }
    return -1;
}
}  // namespace

int FoodLoopSystem::findFoodIndexById(int foodId) const {
    return binaryFindById(foods_, foodId, [](const models::FoodRecord& f) { return f.foodId; });
}

int FoodLoopSystem::findOrgIndexById(int orgId) const {
    return binaryFindById(orgs_, orgId, [](const models::OrganizationRecord& o) { return o.orgId; });
}

int FoodLoopSystem::findOrderIndexById(int orderId) const {
    return binaryFindById(orders_, orderId, [](const models::OrderRecord& o) { return o.orderId; });
}

bool FoodLoopSystem::hasActiveOrdersForFood(int foodId) const {
    for (int i = 0; i < orders_.size(); ++i) {
        if (orders_[i].foodId == foodId && orders_[i].status == models::FoodStatus::Assigned) {
            return true;
        }
    }
    return false;
}

void FoodLoopSystem::appendHistory(int foodId,
                                   int orgId,
                                   models::FoodStatus status,
                                   const std::string& notes) {
    models::DeliveryHistoryEntry entry;
    entry.historyId = nextHistoryId_++;
    entry.foodId = foodId;
    entry.orgId = orgId;
    entry.status = status;
    entry.timestampHour = simulationHour_;
    entry.notes = notes;
    deliveryHistory_.insertAtEnd(entry);
}

void FoodLoopSystem::rebuildPriorityHeap() {
    dsa::DynamicArray<dsa::HeapNode> nodes;
    for (int i = 0; i < foods_.size(); ++i) {
        if ((foods_[i].status == models::FoodStatus::Pending ||
             foods_[i].status == models::FoodStatus::Failed) &&
            foods_[i].quantity > 0) {
            foods_[i].breakdown = ScoringEngine::computeScore(foods_[i], orgs_);
            foods_[i].priorityScore = foods_[i].breakdown.totalScore;
            nodes.pushBack(dsa::HeapNode(foods_[i].foodId, foods_[i].priorityScore));
        }
    }
    priorityHeap_.buildHeap(nodes);
}

bool FoodLoopSystem::isSuitableMatch(const models::FoodRecord& food,
                                     const models::OrganizationRecord& org,
                                     const std::string& categoryNeeded,
                                     int quantityNeeded) const {
    std::string needCat = dsa::toLowerCopy(categoryNeeded);
    std::string foodCat = dsa::toLowerCopy(food.category);
    if (!needCat.empty() && needCat != "any" && foodCat != needCat) {
        return false;
    }

    double effectiveDist = org.distanceKm;
    if (!food.area.empty() && !org.area.empty()) {
        effectiveDist = (org.distanceKm + ScoringEngine::estimateAreaDistanceKm(food.area, org.area)) / 2.0;
    }

    // Tighter distance threshold when food is about to expire
    double maxFeasibleKm = (food.expiryHoursLeft <= 1.5) ? 15.0 : 30.0;
    if (effectiveDist > maxFeasibleKm) {
        return false;
    }

    if (quantityNeeded > 0 && food.quantity * 2 < quantityNeeded) {
        return false;
    }

    return true;
}

int FoodLoopSystem::addSurplusFood(const std::string& name,
                                   const std::string& category,
                                   int quantity,
                                   double expiryHoursLeft,
                                   const std::string& donor,
                                   const std::string& area,
                                   std::string* errorOut,
                                   double originalPrice,
                                   double discountedPrice) {
    if (name.empty() || category.empty() || donor.empty()) {
        if (errorOut) *errorOut = "Food name, category, and donor are required.";
        return -1;
    }
    if (quantity <= 0) {
        if (errorOut) *errorOut = "Quantity must be greater than 0 servings.";
        return -1;
    }
    if (expiryHoursLeft <= 0.0) {
        if (errorOut) *errorOut = "Expiry time must be in the future (> 0 hours).";
        return -1;
    }
    if (discountedPrice < 0.0 || originalPrice < 0.0) {
        if (errorOut) *errorOut = "Prices cannot be negative.";
        return -1;
    }
    if (originalPrice > 0.0 && discountedPrice > originalPrice) {
        if (errorOut) *errorOut = "Rescue price cannot be higher than the original price.";
        return -1;
    }

    models::FoodRecord rec;
    rec.foodId = nextFoodId_++;
    rec.name = name;
    rec.category = category;
    rec.quantity = quantity;
    rec.initialQuantity = quantity;
    rec.expiredQuantity = 0;
    rec.expiryHoursLeft = expiryHoursLeft;
    rec.donor = donor;
    rec.area = area.empty() ? "Central" : area;
    rec.originalPrice = originalPrice > 0.0 ? originalPrice : 500.0;
    rec.discountedPrice =
        discountedPrice > 0.0 ? discountedPrice : std::round(rec.originalPrice * 0.30);
    rec.status = models::FoodStatus::Pending;
    rec.createdAtHour = simulationHour_;
    rec.breakdown = ScoringEngine::computeScore(rec, orgs_);
    rec.priorityScore = rec.breakdown.totalScore;

    foods_.pushBack(rec);


    priorityHeap_.insert(rec.foodId, rec.priorityScore);
    return rec.foodId;
}

bool FoodLoopSystem::claimFoodForCustomer(int foodId,
                                          const std::string& buyerName,
                                          const std::string& notes,
                                          std::string* pickupCodeOut,
                                          std::string* errorOut,
                                          int portions,
                                          const std::string& ownerId) {
    if (buyerName.empty()) {
        if (errorOut) *errorOut = "Customer name is required to reserve a rescue box.";
        return false;
    }
    processExpiry();

    int idx = findFoodIndexById(foodId);
    if (idx < 0) {
        if (errorOut) *errorOut = "Listing not found.";
        return false;
    }

    models::FoodRecord& food = foods_[idx];
    if ((food.status != models::FoodStatus::Pending &&
         food.status != models::FoodStatus::Failed) ||
        food.quantity <= 0) {
        if (errorOut) *errorOut = "This listing is no longer available for reservation.";
        return false;
    }
    if (food.expiryHoursLeft <= 0.0) {
        if (errorOut) *errorOut = "This listing has expired.";
        return false;
    }

    int claimQty = (portions <= 0) ? food.quantity : portions;
    if (claimQty > food.quantity) {
        if (errorOut) {
            *errorOut = "Requested boxes (" + std::to_string(claimQty) +
                        ") exceed remaining stock (" + std::to_string(food.quantity) + ").";
        }
        return false;
    }

    // Clear any stale failed-retry entry for this foodId
    int fqSize = failedDeliveryQueue_.size();
    for (int i = 0; i < fqSize; ++i) {
        models::FoodRequest fReq = failedDeliveryQueue_.dequeue();
        if (fReq.failedFoodId != food.foodId) {
            failedDeliveryQueue_.enqueue(fReq);
        }
    }

    food.quantity -= claimQty;
    food.attemptCount += 1;
    food.buyerName = buyerName;

    models::OrderRecord ord;
    ord.orderId = nextOrderId_++;
    ord.foodId = food.foodId;
    ord.orgId = -1;
    ord.customerName = buyerName;
    ord.ownerId = ownerId;
    ord.portions = claimQty;
    ord.totalOriginalPrice = food.originalPrice * claimQty;
    ord.totalPaidPrice = food.discountedPrice * claimQty;
    ord.pickupCode = "FL-" + std::to_string(100 + ord.orderId);
    ord.status = models::FoodStatus::Assigned;
    ord.createdAtHour = simulationHour_;
    ord.notes = notes;
    orders_.pushBack(ord);

    food.pickupCode = ord.pickupCode;
    if (food.quantity == 0) {
        food.status = models::FoodStatus::Assigned;
        food.assignedOrgId = -1;
        priorityHeap_.removeByFoodId(food.foodId);
    } else {
        food.status = models::FoodStatus::Pending;
        food.breakdown = ScoringEngine::computeScore(food, orgs_);
        food.priorityScore = food.breakdown.totalScore;
        priorityHeap_.updatePriority(food.foodId, food.priorityScore);
    }

    std::string note = "Reserved " + std::to_string(claimQty) + " box(es) by " + buyerName +
                       " (Pass: " + ord.pickupCode + ")";
    if (!notes.empty()) {
        note += " — " + notes;
    }
    appendHistory(food.foodId, -1, models::FoodStatus::Assigned, note);

    if (pickupCodeOut) {
        *pickupCodeOut = ord.pickupCode;
    }
    return true;
}

int FoodLoopSystem::registerOrganization(const std::string& name,
                                         int demandLevel,
                                         double distanceKm,
                                         const std::string& area,
                                         std::string* errorOut) {
    if (name.empty()) {
        if (errorOut) *errorOut = "Organization name is required.";
        return -1;
    }
    if (demandLevel < 1 || demandLevel > 100) {
        if (errorOut) *errorOut = "Demand level must be between 1 and 100.";
        return -1;
    }
    if (distanceKm < 0.0) {
        if (errorOut) *errorOut = "Distance cannot be negative.";
        return -1;
    }

    models::OrganizationRecord org;
    org.orgId = nextOrgId_++;
    org.name = name;
    org.demandLevel = demandLevel;
    org.distanceKm = distanceKm;
    org.area = area.empty() ? "Central" : area;
    orgs_.pushBack(org);

    rebuildPriorityHeap();
    return org.orgId;
}

int FoodLoopSystem::submitFoodRequest(int orgId,
                                      const std::string& categoryNeeded,
                                      int quantityNeeded,
                                      std::string* errorOut) {
    if (findOrgIndexById(orgId) < 0) {
        if (errorOut) *errorOut = "Organization ID not found.";
        return -1;
    }
    if (quantityNeeded <= 0) {
        if (errorOut) *errorOut = "Requested quantity must be greater than 0.";
        return -1;
    }

    models::FoodRequest req;
    req.requestId = nextRequestId_++;
    req.orgId = orgId;
    req.categoryNeeded = categoryNeeded.empty() ? "Any" : categoryNeeded;
    req.quantityNeeded = quantityNeeded;
    req.createdAtHour = simulationHour_;
    req.failedFoodId = -1;

    pendingRequests_.enqueue(req);
    return req.requestId;
}

int FoodLoopSystem::processExpiry() {
    int expiredNow = 0;
    for (int i = 0; i < foods_.size(); ++i) {
        models::FoodRecord& f = foods_[i];
        if ((f.status == models::FoodStatus::Pending ||
             f.status == models::FoodStatus::Assigned ||
             f.status == models::FoodStatus::Failed) &&
            f.expiryHoursLeft <= 0.0) {
            f.expiryHoursLeft = 0.0;
            f.expiredQuantity += f.quantity;
            f.quantity = 0;
            f.status = models::FoodStatus::Expired;
            priorityHeap_.removeByFoodId(f.foodId);

            int targetId = f.foodId;
            // Also expire any uncollected reservations for this listing
            for (int o = 0; o < orders_.size(); ++o) {
                if (orders_[o].foodId == targetId &&
                    orders_[o].status == models::FoodStatus::Assigned) {
                    orders_[o].status = models::FoodStatus::Expired;
                }
            }

            appendHistory(f.foodId, f.assignedOrgId, models::FoodStatus::Expired,
                          "Expired before completed pickup/delivery");
            ++expiredNow;
        }
    }

    // Prune expired items from failedDeliveryQueue_
    int failedCount = failedDeliveryQueue_.size();
    for (int i = 0; i < failedCount; ++i) {
        models::FoodRequest req = failedDeliveryQueue_.dequeue();
        int idx = findFoodIndexById(req.failedFoodId);
        if (idx >= 0 && foods_[idx].status != models::FoodStatus::Expired &&
            foods_[idx].status != models::FoodStatus::Delivered) {
            failedDeliveryQueue_.enqueue(req);
        }
    }

    rebuildPriorityHeap();
    return expiredNow;
}

int FoodLoopSystem::advanceTime(double hours) {
    if (hours <= 0.0) {
        return 0;
    }
    simulationHour_ += hours;
    for (int i = 0; i < foods_.size(); ++i) {
        if (foods_[i].status == models::FoodStatus::Pending ||
            foods_[i].status == models::FoodStatus::Assigned ||
            foods_[i].status == models::FoodStatus::Failed) {
            foods_[i].expiryHoursLeft -= hours;
        }
    }
    return processExpiry();
}

dsa::DynamicArray<models::FoodRecord> FoodLoopSystem::getExpiringSoonAlerts(double thresholdHours) const {
    dsa::DynamicArray<models::FoodRecord> alerts;
    for (int i = 0; i < foods_.size(); ++i) {
        if ((foods_[i].status == models::FoodStatus::Pending ||
             foods_[i].status == models::FoodStatus::Failed ||
             foods_[i].status == models::FoodStatus::Assigned) &&
            foods_[i].expiryHoursLeft > 0.0 &&
            foods_[i].expiryHoursLeft <= thresholdHours) {
            alerts.pushBack(foods_[i]);
        }
    }
    dsa::mergeSortFoods(alerts, dsa::SortField::Expiry);
    return alerts;
}

MatchResult FoodLoopSystem::matchNextUrgentFood() {
    MatchResult res;
    processExpiry();

    if (priorityHeap_.empty()) {
        res.reason = "All surplus boxes are already reserved or dispatched.";
        return res;
    }
    if (orgs_.empty()) {
        res.reason = "No welfare kitchens registered yet.";
        return res;
    }

    dsa::HeapNode topNode = priorityHeap_.extractMin();
    int foodIdx = findFoodIndexById(topNode.foodId);
    if (foodIdx < 0) {
        res.reason = "Food record not found for heap node.";
        return res;
    }

    models::FoodRecord& food = foods_[foodIdx];
    res.foodId = food.foodId;
    res.foodName = food.name;

    bool wasFailedRetry = (food.status == models::FoodStatus::Failed);
    int failedPrevOrgId = food.assignedOrgId;

    // 1. Check FIFO pending requests first
    int qSize = pendingRequests_.size();
    int matchedOrgIdx = -1;
    int matchedReqId = -1;

    for (int i = 0; i < qSize; ++i) {
        models::FoodRequest req = pendingRequests_.dequeue();
        int orgIdx = findOrgIndexById(req.orgId);

        bool canTry = (orgIdx >= 0) &&
                      !(wasFailedRetry && req.orgId == failedPrevOrgId && orgs_.size() > 1) &&
                      isSuitableMatch(food, orgs_[orgIdx], req.categoryNeeded, req.quantityNeeded);

        if (matchedOrgIdx < 0 && canTry) {
            matchedOrgIdx = orgIdx;
            matchedReqId = req.requestId;
            // Consumed this request from queue
        } else {
            pendingRequests_.enqueue(req);
        }
    }

    // 2. Fallback: check registered organizations list if no pending queue request matched
    if (matchedOrgIdx < 0) {
        int bestOrgIdx = -1;
        double bestOrgRank = -1e9;
        for (int i = 0; i < orgs_.size(); ++i) {
            if (wasFailedRetry && orgs_[i].orgId == failedPrevOrgId && orgs_.size() > 1) {
                continue;
            }
            if (isSuitableMatch(food, orgs_[i], "Any", 0)) {
                double rank = static_cast<double>(orgs_[i].demandLevel) - orgs_[i].distanceKm * 1.5;
                if (rank > bestOrgRank) {
                    bestOrgRank = rank;
                    bestOrgIdx = i;
                }
            }
        }
        matchedOrgIdx = bestOrgIdx;
    }

    if (matchedOrgIdx >= 0) {
        // If this food was waiting in failedDeliveryQueue_, dequeue its retry token
        int fqSize = failedDeliveryQueue_.size();
        for (int i = 0; i < fqSize; ++i) {
            models::FoodRequest fReq = failedDeliveryQueue_.dequeue();
            if (fReq.failedFoodId != food.foodId) {
                failedDeliveryQueue_.enqueue(fReq);
            } else {
                res.viaFailedRetryQueue = true;
            }
        }

        const models::OrganizationRecord& org = orgs_[matchedOrgIdx];
        int dispatchQty = food.quantity;
        food.quantity = 0;
        food.status = models::FoodStatus::Assigned;
        food.assignedOrgId = org.orgId;
        food.attemptCount += 1;

        models::OrderRecord ord;
        ord.orderId = nextOrderId_++;
        ord.foodId = food.foodId;
        ord.orgId = org.orgId;
        ord.customerName = org.name;
        ord.portions = dispatchQty;
        ord.totalOriginalPrice = food.originalPrice * dispatchQty;
        ord.totalPaidPrice = 0.0;
        ord.pickupCode = "NGO-" + std::to_string(100 + ord.orderId);
        ord.status = models::FoodStatus::Assigned;
        ord.createdAtHour = simulationHour_;
        ord.notes = "Welfare shelter dispatch";
        orders_.pushBack(ord);
        food.pickupCode = ord.pickupCode;

        std::string note = matchedReqId > 0
                               ? ("Dispatched " + std::to_string(dispatchQty) + " box(es) to " + org.name + " (Request #" + std::to_string(matchedReqId) + ")")
                               : (res.viaFailedRetryQueue ? ("Re-routed to " + org.name + " from retry queue")
                                                          : ("Dispatched to " + org.name));
        appendHistory(food.foodId, org.orgId, models::FoodStatus::Assigned, note);

        res.matched = true;
        res.orgId = org.orgId;
        res.orgName = org.name;
        res.requestId = matchedReqId;
        res.reason = note;
        return res;
    }

    // No suitable organization found right now -> keep food in heap
    priorityHeap_.insert(food.foodId, food.priorityScore);
    res.matched = false;
    res.reason = "No shelter within pickup range right now; box remains live on the marketplace.";
    return res;
}

dsa::DynamicArray<MatchResult> FoodLoopSystem::runMatchingRound() {
    dsa::DynamicArray<MatchResult> results;
    processExpiry();

    // Try matching each currently available item in heap at most once per round
    int maxAttempts = priorityHeap_.size();
    dsa::DynamicArray<dsa::HeapNode> unmatchable;

    for (int i = 0; i < maxAttempts; ++i) {
        if (priorityHeap_.empty()) break;
        dsa::HeapNode peek = priorityHeap_.peekMin();
        MatchResult mr = matchNextUrgentFood();
        results.pushBack(mr);
        if (!mr.matched) {
            // Pull unmatchable item out temporarily so subsequent items in heap can still match
            priorityHeap_.removeByFoodId(peek.foodId);
            unmatchable.pushBack(peek);
        }
    }

    for (int i = 0; i < unmatchable.size(); ++i) {
        priorityHeap_.insert(unmatchable[i].foodId, unmatchable[i].priorityScore);
    }

    return results;
}

bool FoodLoopSystem::markOrderOutcome(int orderId,
                                      bool delivered,
                                      const std::string& notes,
                                      std::string* errorOut) {
    int oIdx = findOrderIndexById(orderId);
    if (oIdx < 0) {
        if (errorOut) *errorOut = "Order ID not found.";
        return false;
    }

    models::OrderRecord& ord = orders_[oIdx];
    if (ord.status != models::FoodStatus::Assigned) {
        if (errorOut) *errorOut = "Only active reserved orders can be updated.";
        return false;
    }

    int fIdx = findFoodIndexById(ord.foodId);
    if (fIdx < 0) {
        if (errorOut) *errorOut = "Listing for order not found.";
        return false;
    }
    models::FoodRecord& food = foods_[fIdx];
    int orgId = ord.orgId;

    if (delivered) {
        ord.status = models::FoodStatus::Delivered;
        if (food.quantity == 0 && !hasActiveOrdersForFood(food.foodId)) {
            food.status = models::FoodStatus::Delivered;
            priorityHeap_.removeByFoodId(food.foodId);
        }
        appendHistory(food.foodId, orgId, models::FoodStatus::Delivered,
                      notes.empty() ? ("Completed pickup/delivery (" + ord.pickupCode + ")") : notes);
    } else {
        ord.status = models::FoodStatus::Failed;
        food.quantity += ord.portions;
        if (food.expiryHoursLeft > 0.0) {
            food.status = models::FoodStatus::Failed;
            food.breakdown = ScoringEngine::computeScore(food, orgs_);
            food.priorityScore = food.breakdown.totalScore;
            priorityHeap_.insert(food.foodId, food.priorityScore);

            if (orgId > 0) {
                models::FoodRequest retryReq;
                retryReq.requestId = nextRequestId_++;
                retryReq.orgId = orgId;
                retryReq.categoryNeeded = food.category;
                retryReq.quantityNeeded = food.quantity;
                retryReq.createdAtHour = simulationHour_;
                retryReq.failedFoodId = food.foodId;
                failedDeliveryQueue_.enqueue(retryReq);
            }
        } else {
            food.expiredQuantity += food.quantity;
            food.quantity = 0;
            food.status = models::FoodStatus::Expired;
        }
        appendHistory(food.foodId, orgId, models::FoodStatus::Failed,
                      notes.empty() ? ("No-show / delivery failed (" + ord.pickupCode + "); relisted") : notes);
    }
    return true;
}

bool FoodLoopSystem::markDeliveryOutcome(int foodId,
                                         bool delivered,
                                         const std::string& notes,
                                         std::string* errorOut) {
    // Delegate to the latest active order for this foodId if one exists
    for (int i = orders_.size() - 1; i >= 0; --i) {
        if (orders_[i].foodId == foodId && orders_[i].status == models::FoodStatus::Assigned) {
            return markOrderOutcome(orders_[i].orderId, delivered, notes, errorOut);
        }
    }

    int idx = findFoodIndexById(foodId);
    if (idx < 0) {
        if (errorOut) *errorOut = "Food ID not found.";
        return false;
    }
    if (errorOut) *errorOut = "Only Assigned food items can be marked Delivered or Failed.";
    return false;
}

SearchSortResult FoodLoopSystem::searchByLinear(const std::string& field, const std::string& query) const {
    SearchSortResult out;
    out.records = dsa::linearSearchFoods(foods_, field, query, &out.metrics);
    return out;
}

SearchSortResult FoodLoopSystem::sortFoods(dsa::SortField field) const {
    SearchSortResult out;
    out.records = foods_;
    out.metrics = dsa::mergeSortFoods(out.records, field);
    return out;
}

models::WasteReport FoodLoopSystem::generateWasteReport() const {
    models::WasteReport r;
    r.totalFoodRecords = foods_.size();
    for (int i = 0; i < foods_.size(); ++i) {
        const models::FoodRecord& f = foods_[i];
        r.totalServingsDonated += f.initialQuantity;
        r.totalServingsActive += f.quantity;
        r.totalServingsExpired += f.expiredQuantity;

        switch (f.status) {
            case models::FoodStatus::Pending:
                ++r.pendingCount;
                if (f.expiryHoursLeft <= 3.0 && f.quantity > 0) ++r.expiringSoonCount;
                break;
            case models::FoodStatus::Assigned:
                ++r.assignedCount;
                if (f.expiryHoursLeft <= 3.0) ++r.expiringSoonCount;
                break;
            case models::FoodStatus::Delivered:
                ++r.deliveredCount;
                break;
            case models::FoodStatus::Failed:
                ++r.failedCount;
                if (f.expiryHoursLeft <= 3.0 && f.quantity > 0) ++r.expiringSoonCount;
                break;
            case models::FoodStatus::Expired:
                ++r.expiredCount;
                break;
        }
    }

    for (int i = 0; i < orders_.size(); ++i) {
        const models::OrderRecord& o = orders_[i];
        if (o.status == models::FoodStatus::Assigned) {
            r.totalServingsActive += o.portions;
        } else if (o.status == models::FoodStatus::Delivered) {
            r.totalServingsDelivered += o.portions;
            if (o.orgId < 0) {
                r.totalOriginalValue += o.totalOriginalPrice;
                r.totalRescuedRevenue += o.totalPaidPrice;
                r.totalCustomerSavings += (o.totalOriginalPrice > o.totalPaidPrice)
                                              ? (o.totalOriginalPrice - o.totalPaidPrice)
                                              : 0.0;
            }
        } else if (o.status == models::FoodStatus::Expired) {
            r.totalServingsExpired += o.portions;
        }
    }

    int resolvedServings = r.totalServingsDelivered + r.totalServingsExpired;
    if (resolvedServings > 0) {
        r.rescueRatePercent = (static_cast<double>(r.totalServingsDelivered) / resolvedServings) * 100.0;
    } else if (r.totalServingsDonated > 0) {
        r.rescueRatePercent = 0.0;
    }
    return r;
}

bool FoodLoopSystem::hasSavedData(const std::string& dirPath) {
    std::error_code ec;
    return std::filesystem::exists(dirPath + "/foods.csv", ec) ||
           std::filesystem::exists(dirPath + "/meta.txt", ec);
}

bool FoodLoopSystem::saveToDirectory(const std::string& dirPath, std::string* errorOut) const {
    std::error_code ec;
    std::filesystem::create_directories(dirPath, ec);
    if (ec) {
        if (errorOut) *errorOut = "Could not create data directory: " + ec.message();
        return false;
    }

    // Serialise every table in memory first, then flush each one atomically.
    // meta.txt is written last because it carries the id counters.
    std::ostringstream foodsOut, orgsOut, requestsOut, historyOut, ordersOut, metaOut;
    for (std::ostringstream* s : {&foodsOut, &orgsOut, &requestsOut, &historyOut, &ordersOut, &metaOut}) {
        *s << std::setprecision(12);
    }

    for (int i = 0; i < foods_.size(); ++i) {
        const auto& f = foods_[i];
        foodsOut << f.foodId << "|" << sanitizeCsv(f.name) << "|" << sanitizeCsv(f.category) << "|"
                 << f.quantity << "|" << f.expiryHoursLeft << "|" << sanitizeCsv(f.donor) << "|"
                 << sanitizeCsv(f.area) << "|" << models::statusToString(f.status) << "|"
                 << f.priorityScore << "|" << f.assignedOrgId << "|" << f.attemptCount << "|"
                 << f.createdAtHour << "|" << f.originalPrice << "|" << f.discountedPrice << "|"
                 << sanitizeCsv(f.buyerName) << "|" << sanitizeCsv(f.pickupCode) << "|"
                 << f.initialQuantity << "|" << f.expiredQuantity << "\n";
    }

    for (int i = 0; i < orgs_.size(); ++i) {
        const auto& o = orgs_[i];
        orgsOut << o.orgId << "|" << sanitizeCsv(o.name) << "|" << o.demandLevel << "|"
                << o.distanceKm << "|" << sanitizeCsv(o.area) << "\n";
    }

    dsa::DynamicArray<models::FoodRequest> pending = pendingRequests_.toArray();
    for (int i = 0; i < pending.size(); ++i) {
        const auto& r = pending[i];
        requestsOut << "PENDING|" << r.requestId << "|" << r.orgId << "|"
                    << sanitizeCsv(r.categoryNeeded) << "|" << r.quantityNeeded << "|"
                    << r.createdAtHour << "|" << r.failedFoodId << "\n";
    }
    dsa::DynamicArray<models::FoodRequest> failed = failedDeliveryQueue_.toArray();
    for (int i = 0; i < failed.size(); ++i) {
        const auto& r = failed[i];
        requestsOut << "FAILED|" << r.requestId << "|" << r.orgId << "|"
                    << sanitizeCsv(r.categoryNeeded) << "|" << r.quantityNeeded << "|"
                    << r.createdAtHour << "|" << r.failedFoodId << "\n";
    }

    deliveryHistory_.traverse([&historyOut](const models::DeliveryHistoryEntry& h) {
        historyOut << h.historyId << "|" << h.foodId << "|" << h.orgId << "|"
                   << models::statusToString(h.status) << "|" << h.timestampHour << "|"
                   << sanitizeCsv(h.notes) << "\n";
    });

    for (int i = 0; i < orders_.size(); ++i) {
        const auto& o = orders_[i];
        ordersOut << o.orderId << "|" << o.foodId << "|" << o.orgId << "|"
                  << sanitizeCsv(o.customerName) << "|" << o.portions << "|"
                  << o.totalOriginalPrice << "|" << o.totalPaidPrice << "|"
                  << sanitizeCsv(o.pickupCode) << "|" << models::statusToString(o.status) << "|"
                  << o.createdAtHour << "|" << sanitizeCsv(o.notes) << "|"
                  << sanitizeCsv(o.ownerId) << "\n";
    }

    metaOut << simulationHour_ << "|" << nextFoodId_ << "|" << nextOrgId_ << "|"
            << nextRequestId_ << "|" << nextHistoryId_ << "|" << nextOrderId_ << "\n";

    return writeFileAtomic(dirPath + "/foods.csv", foodsOut.str(), errorOut) &&
           writeFileAtomic(dirPath + "/organizations.csv", orgsOut.str(), errorOut) &&
           writeFileAtomic(dirPath + "/requests.csv", requestsOut.str(), errorOut) &&
           writeFileAtomic(dirPath + "/history.csv", historyOut.str(), errorOut) &&
           writeFileAtomic(dirPath + "/orders.csv", ordersOut.str(), errorOut) &&
           writeFileAtomic(dirPath + "/meta.txt", metaOut.str(), errorOut);
}

bool FoodLoopSystem::loadFromDirectory(const std::string& dirPath, std::string* errorOut) {
    if (!hasSavedData(dirPath)) {
        if (errorOut) *errorOut = "No saved data found in directory.";
        return false;
    }

    clearAll();
    std::string err;

    bool ok =
        // 1. meta.txt (id counters + simulation clock)
        readPipeRows(dirPath + "/meta.txt", "meta.txt", &err,
                     [this](const dsa::DynamicArray<std::string>& p) {
                         if (p.size() < 5) {
                             throw std::runtime_error("expected at least 5 fields");
                         }
                         simulationHour_ = parseDouble(p[0]);
                         nextFoodId_ = parseInt(p[1]);
                         nextOrgId_ = parseInt(p[2]);
                         nextRequestId_ = parseInt(p[3]);
                         nextHistoryId_ = parseInt(p[4]);
                         if (p.size() >= 6) {
                             nextOrderId_ = parseInt(p[5]);
                         }
                     }) &&
        // 2. organizations.csv
        readPipeRows(dirPath + "/organizations.csv", "organizations.csv", &err,
                     [this](const dsa::DynamicArray<std::string>& p) {
                         if (p.size() < 5) {
                             throw std::runtime_error("expected 5 fields");
                         }
                         models::OrganizationRecord o;
                         o.orgId = parseInt(p[0]);
                         o.name = p[1];
                         o.demandLevel = parseInt(p[2]);
                         o.distanceKm = parseDouble(p[3]);
                         o.area = p[4];
                         orgs_.pushBack(o);
                         if (o.orgId >= nextOrgId_) nextOrgId_ = o.orgId + 1;
                     }) &&
        // 3. foods.csv
        readPipeRows(dirPath + "/foods.csv", "foods.csv", &err,
                     [this](const dsa::DynamicArray<std::string>& p) {
                         if (p.size() < 12) {
                             throw std::runtime_error("expected at least 12 fields");
                         }
                         models::FoodRecord f;
                         f.foodId = parseInt(p[0]);
                         f.name = p[1];
                         f.category = p[2];
                         f.quantity = parseInt(p[3]);
                         f.expiryHoursLeft = parseDouble(p[4]);
                         f.donor = p[5];
                         f.area = p[6];
                         f.status = models::stringToStatus(p[7]);
                         f.priorityScore = parseDouble(p[8]);
                         f.assignedOrgId = parseInt(p[9]);
                         f.attemptCount = parseInt(p[10]);
                         f.createdAtHour = parseDouble(p[11]);
                         if (p.size() >= 16) {
                             f.originalPrice = parseDouble(p[12]);
                             f.discountedPrice = parseDouble(p[13]);
                             f.buyerName = p[14];
                             f.pickupCode = p[15];
                         }
                         if (p.size() >= 18) {
                             f.initialQuantity = parseInt(p[16]);
                             f.expiredQuantity = parseInt(p[17]);
                         } else {
                             f.initialQuantity = f.quantity;
                             f.expiredQuantity =
                                 (f.status == models::FoodStatus::Expired) ? f.quantity : 0;
                         }
                         f.breakdown = ScoringEngine::computeScore(f, orgs_);
                         f.priorityScore = f.breakdown.totalScore;
                         foods_.pushBack(f);
                         if (f.foodId >= nextFoodId_) nextFoodId_ = f.foodId + 1;
                     }) &&
        // 4. requests.csv (PENDING and FAILED queues, order preserved = FIFO)
        readPipeRows(dirPath + "/requests.csv", "requests.csv", &err,
                     [this](const dsa::DynamicArray<std::string>& p) {
                         if (p.size() < 7) {
                             throw std::runtime_error("expected 7 fields");
                         }
                         models::FoodRequest r;
                         r.requestId = parseInt(p[1]);
                         r.orgId = parseInt(p[2]);
                         r.categoryNeeded = p[3];
                         r.quantityNeeded = parseInt(p[4]);
                         r.createdAtHour = parseDouble(p[5]);
                         r.failedFoodId = parseInt(p[6]);
                         if (p[0] == "FAILED") {
                             failedDeliveryQueue_.enqueue(r);
                         } else {
                             pendingRequests_.enqueue(r);
                         }
                         if (r.requestId >= nextRequestId_) nextRequestId_ = r.requestId + 1;
                     }) &&
        // 5. history.csv
        readPipeRows(dirPath + "/history.csv", "history.csv", &err,
                     [this](const dsa::DynamicArray<std::string>& p) {
                         if (p.size() < 6) {
                             throw std::runtime_error("expected 6 fields");
                         }
                         models::DeliveryHistoryEntry h;
                         h.historyId = parseInt(p[0]);
                         h.foodId = parseInt(p[1]);
                         h.orgId = parseInt(p[2]);
                         h.status = models::stringToStatus(p[3]);
                         h.timestampHour = parseDouble(p[4]);
                         h.notes = p[5];
                         deliveryHistory_.insertAtEnd(h);
                         if (h.historyId >= nextHistoryId_) nextHistoryId_ = h.historyId + 1;
                     }) &&
        // 6. orders.csv (column 12, ownerId, is optional for files written by older builds)
        readPipeRows(dirPath + "/orders.csv", "orders.csv", &err,
                     [this](const dsa::DynamicArray<std::string>& p) {
                         if (p.size() < 11) {
                             throw std::runtime_error("expected at least 11 fields");
                         }
                         models::OrderRecord o;
                         o.orderId = parseInt(p[0]);
                         o.foodId = parseInt(p[1]);
                         o.orgId = parseInt(p[2]);
                         o.customerName = p[3];
                         o.portions = parseInt(p[4]);
                         o.totalOriginalPrice = parseDouble(p[5]);
                         o.totalPaidPrice = parseDouble(p[6]);
                         o.pickupCode = p[7];
                         o.status = models::stringToStatus(p[8]);
                         o.createdAtHour = parseDouble(p[9]);
                         o.notes = p[10];
                         if (p.size() >= 12) {
                             o.ownerId = p[11];
                         }
                         orders_.pushBack(o);
                         if (o.orderId >= nextOrderId_) nextOrderId_ = o.orderId + 1;
                     });

    if (!ok) {
        clearAll();
        if (errorOut) *errorOut = err;
        return false;
    }

    rebuildPriorityHeap();
    return true;
}

void FoodLoopSystem::clearAll() {
    foods_.clear();
    orgs_.clear();
    orders_.clear();
    priorityHeap_.clear();
    deliveryHistory_.clear();
    pendingRequests_.clear();
    failedDeliveryQueue_.clear();
    simulationHour_ = 0.0;
    nextFoodId_ = 1;
    nextOrgId_ = 1;
    nextRequestId_ = 1;
    nextHistoryId_ = 1;
    nextOrderId_ = 1;
}

void FoodLoopSystem::loadSampleData() {
    clearAll();

    int org1 = registerOrganization("Edhi Community Kitchen", 92, 3.5, "Saddar");
    int org2 = registerOrganization("Saylani Dastarkhwan", 85, 6.0, "Gulshan");
    int org3 = registerOrganization("Chhipa Shelter Home", 74, 4.0, "Clifton");
    int org4 = registerOrganization("Al-Khidmat Welfare Hub", 68, 12.0, "North Nazimabad");

    addSurplusFood("Artisan Sourdough & Croissant Box", "Bakery", 6, 1.8, "Pie in the Sky", "Clifton", nullptr, 1200, 350);
    addSurplusFood("Chicken Dum Biryani Meal Box", "Cooked Meals", 8, 2.5, "Kolachi Restaurant", "Clifton", nullptr, 950, 290);
    addSurplusFood("Daal Makhani & 2 Naan Combo", "Cooked Meals", 10, 1.4, "Student Biryani", "Saddar", nullptr, 450, 140);
    addSurplusFood("Iced Latte & Club Sandwich Pack", "Cafe & Snacks", 5, 2.2, "Espresso Cafe", "Gulshan", nullptr, 1100, 320);
    addSurplusFood("Fresh Seasonal Fruit Crate", "Produce", 7, 8.0, "Naheed Super Market", "Saddar", nullptr, 800, 240);
    addSurplusFood("Milk, Yogurt & Cheese Saver Pack", "Dairy", 6, 4.5, "Metro Cash & Carry", "Gulshan", nullptr, 900, 300);
    addSurplusFood("Assorted Tea & Digestive Biscuits", "Groceries", 15, 48.0, "Imtiaz Supermarket", "Gulshan", nullptr, 500, 180);
    addSurplusFood("BBQ Tikka & Paratha Box", "Cooked Meals", 5, 1.9, "BBQ Tonight", "Clifton", nullptr, 1050, 320);

    submitFoodRequest(org1, "Cooked Meals", 5);
    submitFoodRequest(org2, "Bakery", 4);
    submitFoodRequest(org3, "Any", 4);
    submitFoodRequest(org4, "Produce", 6);
}

const models::FoodRecord* FoodLoopSystem::getFoodById(int foodId) const {
    int idx = findFoodIndexById(foodId);
    return idx >= 0 ? &foods_[idx] : nullptr;
}

const models::OrganizationRecord* FoodLoopSystem::getOrgById(int orgId) const {
    int idx = findOrgIndexById(orgId);
    return idx >= 0 ? &orgs_[idx] : nullptr;
}

}  // namespace foodloop::core
