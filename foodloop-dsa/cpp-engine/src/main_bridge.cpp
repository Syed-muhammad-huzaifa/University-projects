#include "../include/core/FoodLoopSystem.hpp"
#include <iomanip>
#include <exception>
#include <iostream>
#include <sstream>
#include <string>

using namespace foodloop;

namespace {

std::string jsonEscape(const std::string& s) {
    std::ostringstream o;
    for (char c : s) {
        switch (c) {
            case '"': o << "\\\""; break;
            case '\\': o << "\\\\"; break;
            case '\b': o << "\\b"; break;
            case '\f': o << "\\f"; break;
            case '\n': o << "\\n"; break;
            case '\r': o << "\\r"; break;
            case '\t': o << "\\t"; break;
            default:
                if (static_cast<unsigned char>(c) < 0x20) {
                    o << "\\u" << std::hex << std::setw(4) << std::setfill('0')
                      << static_cast<int>(static_cast<unsigned char>(c));
                } else {
                    o << c;
                }
        }
    }
    return o.str();
}

std::string jsonStr(const std::string& s) {
    return "\"" + jsonEscape(s) + "\"";
}

std::string serializeFood(const models::FoodRecord& f) {
    std::ostringstream o;
    o << std::fixed << std::setprecision(2);
    o << "{"
      << "\"foodId\":" << f.foodId << ","
      << "\"name\":" << jsonStr(f.name) << ","
      << "\"category\":" << jsonStr(f.category) << ","
      << "\"quantity\":" << f.quantity << ","
      << "\"initialQuantity\":" << f.initialQuantity << ","
      << "\"expiredQuantity\":" << f.expiredQuantity << ","
      << "\"expiryHoursLeft\":" << f.expiryHoursLeft << ","
      << "\"donor\":" << jsonStr(f.donor) << ","
      << "\"area\":" << jsonStr(f.area) << ","
      << "\"originalPrice\":" << f.originalPrice << ","
      << "\"discountedPrice\":" << f.discountedPrice << ","
      << "\"discountPercent\":" << f.discountPercent() << ","
      << "\"status\":" << jsonStr(models::statusToString(f.status)) << ","
      << "\"priorityScore\":" << f.priorityScore << ","
      << "\"assignedOrgId\":" << f.assignedOrgId << ","
      << "\"buyerName\":" << jsonStr(f.buyerName) << ","
      << "\"pickupCode\":" << jsonStr(f.pickupCode) << ","
      << "\"attemptCount\":" << f.attemptCount << ","
      << "\"createdAtHour\":" << f.createdAtHour << ","
      << "\"breakdown\":{"
      << "\"expiryScore\":" << f.breakdown.expiryScore << ","
      << "\"quantityScore\":" << f.breakdown.quantityScore << ","
      << "\"demandScore\":" << f.breakdown.demandScore << ","
      << "\"feasibilityScore\":" << f.breakdown.feasibilityScore << ","
      << "\"totalScore\":" << f.breakdown.totalScore
      << "}"
      << "}";
    return o.str();
}

std::string serializeFoodsArray(const dsa::DynamicArray<models::FoodRecord>& arr) {
    std::ostringstream o;
    o << "[";
    for (int i = 0; i < arr.size(); ++i) {
        if (i > 0) o << ",";
        o << serializeFood(arr[i]);
    }
    o << "]";
    return o.str();
}

std::string serializeMetrics(const dsa::AlgorithmMetrics& m) {
    std::ostringstream o;
    o << std::fixed << std::setprecision(2);
    o << "{"
      << "\"algorithmName\":" << jsonStr(m.algorithmName) << ","
      << "\"comparisons\":" << m.comparisons << ","
      << "\"durationMicros\":" << m.durationMicros
      << "}";
    return o.str();
}

std::string getArg(int argc, char** argv, const std::string& key, const std::string& defVal = "") {
    for (int i = 1; i + 1 < argc; ++i) {
        if (std::string(argv[i]) == key) {
            return std::string(argv[i + 1]);
        }
    }
    return defVal;
}

int safeStoi(const std::string& s, int defVal = 0) {
    try {
        if (s.empty()) return defVal;
        return std::stoi(s);
    } catch (...) {
        return defVal;
    }
}

double safeStod(const std::string& s, double defVal = 0.0) {
    try {
        if (s.empty()) return defVal;
        return std::stod(s);
    } catch (...) {
        return defVal;
    }
}

dsa::SortField parseSortField(const std::string& s) {
    std::string l = dsa::toLowerCopy(s);
    if (l == "expiry") return dsa::SortField::Expiry;
    if (l == "quantity") return dsa::SortField::Quantity;
    if (l == "category") return dsa::SortField::Category;
    if (l == "price") return dsa::SortField::Price;
    if (l == "discount") return dsa::SortField::Discount;
    if (l == "id" || l == "foodid") return dsa::SortField::FoodId;
    return dsa::SortField::Priority;
}

}  // namespace

int main(int argc, char** argv) {
    std::string dataDir = getArg(argc, argv, "--data-dir", "../data");
    std::string action = getArg(argc, argv, "--action", "snapshot");

    core::FoodLoopSystem system;
    std::string err;
    bool ok = true;
    std::string message = "OK";
    std::string errorCode;
    std::string extraJson = "null";
    bool shouldSave = false;

    // First boot (no data folder yet) seeds the demo scenario. If data exists but
    // cannot be parsed we must NOT overwrite it with sample data: report the error
    // and refuse to run any action so the user can repair the file.
    bool dataLoadFailed = false;
    if (core::FoodLoopSystem::hasSavedData(dataDir)) {
        if (!system.loadFromDirectory(dataDir, &err)) {
            dataLoadFailed = true;
            errorCode = "DATA_CORRUPT";
        }
    } else {
        system.loadSampleData();
        if (!system.saveToDirectory(dataDir, &err)) {
            ok = false;
            errorCode = "DATA_WRITE_FAILED";
            message = "Could not create initial data files: " + err;
        }
    }

    try {
    if (dataLoadFailed) {
        ok = false;
        message = err + ". Fix or delete the file in the data folder, then retry.";
    } else if (action == "snapshot") {
        message = "Snapshot loaded from C++ engine.";
    } else if (action == "load-sample") {
        system.loadSampleData();
        shouldSave = true;
        message = "Demo restored with 8 fresh surplus restaurant & bakery deals.";
    } else if (action == "reset") {
        system.clearAll();
        shouldSave = true;
        message = "Cleared all listings and orders.";
    } else if (action == "add-food") {
        std::string name = getArg(argc, argv, "--name");
        std::string cat = getArg(argc, argv, "--category");
        int qty = safeStoi(getArg(argc, argv, "--quantity", "0"), 0);
        double exp = safeStod(getArg(argc, argv, "--expiry", "0"), 0.0);
        std::string donor = getArg(argc, argv, "--donor");
        std::string area = getArg(argc, argv, "--area", "Central");
        double origPrice = safeStod(getArg(argc, argv, "--original-price", "0"), 0.0);
        double discPrice = safeStod(getArg(argc, argv, "--discounted-price", "0"), 0.0);
        int id = system.addSurplusFood(name, cat, qty, exp, donor, area, &err, origPrice, discPrice);
        if (id > 0) {
            shouldSave = true;
            message = "Published \"" + name + "\" (" + std::to_string(qty) + " boxes) to the live marketplace.";
            extraJson = "{\"createdFoodId\":" + std::to_string(id) + "}";
        } else {
            ok = false;
            message = err;
        }
    } else if (action == "claim-food") {
        int foodId = safeStoi(getArg(argc, argv, "--food-id", "0"), 0);
        std::string buyer = getArg(argc, argv, "--buyer");
        std::string note = getArg(argc, argv, "--note", "");
        int portions = safeStoi(getArg(argc, argv, "--portions", "0"), 0);
        std::string owner = getArg(argc, argv, "--owner", "");
        std::string code;
        if (system.claimFoodForCustomer(foodId, buyer, note, &code, &err, portions, owner)) {
            shouldSave = true;
            message = "Reserved! Show pickup pass " + code + " at the partner counter.";
            extraJson = "{\"pickupCode\":" + jsonStr(code) + ",\"foodId\":" + std::to_string(foodId) + "}";
        } else {
            ok = false;
            message = err;
        }
    } else if (action == "mark-order") {
        int orderId = safeStoi(getArg(argc, argv, "--order-id", "0"), 0);
        std::string outcome = getArg(argc, argv, "--outcome", "delivered");
        std::string notes = getArg(argc, argv, "--notes", "");
        bool delivered = (dsa::toLowerCopy(outcome) == "delivered");
        if (system.markOrderOutcome(orderId, delivered, notes, &err)) {
            shouldSave = true;
            message = delivered
                          ? "Confirmed! Boxes marked as picked up."
                          : "Marked as no-show — boxes have been restored to the live marketplace.";
        } else {
            ok = false;
            message = err;
        }
    } else if (action == "add-org") {
        std::string name = getArg(argc, argv, "--name");
        int demand = safeStoi(getArg(argc, argv, "--demand", "50"), 50);
        double dist = safeStod(getArg(argc, argv, "--distance", "5"), 5.0);
        std::string area = getArg(argc, argv, "--area", "Central");
        int id = system.registerOrganization(name, demand, dist, area, &err);
        if (id > 0) {
            shouldSave = true;
            message = "Registered welfare partner " + name + ".";
            extraJson = "{\"createdOrgId\":" + std::to_string(id) + "}";
        } else {
            ok = false;
            message = err;
        }
    } else if (action == "add-request") {
        int orgId = safeStoi(getArg(argc, argv, "--org-id", "0"), 0);
        std::string cat = getArg(argc, argv, "--category", "Any");
        int qty = safeStoi(getArg(argc, argv, "--quantity", "0"), 0);
        int id = system.submitFoodRequest(orgId, cat, qty, &err);
        if (id > 0) {
            shouldSave = true;
            message = "Meal request added to the shelter queue.";
            extraJson = "{\"createdRequestId\":" + std::to_string(id) + "}";
        } else {
            ok = false;
            message = err;
        }
    } else if (action == "match-next") {
        core::MatchResult mr = system.matchNextUrgentFood();
        shouldSave = true;
        ok = true;
        message = mr.matched
                      ? ("Dispatched " + mr.foodName + " to " + mr.orgName)
                      : mr.reason;
        std::ostringstream mj;
        mj << "{\"matches\":[{\"matched\":" << (mr.matched ? "true" : "false")
           << ",\"foodId\":" << mr.foodId
           << ",\"foodName\":" << jsonStr(mr.foodName)
           << ",\"orgId\":" << mr.orgId
           << ",\"orgName\":" << jsonStr(mr.orgName)
           << ",\"requestId\":" << mr.requestId
           << ",\"viaFailedRetryQueue\":" << (mr.viaFailedRetryQueue ? "true" : "false")
           << ",\"reason\":" << jsonStr(mr.reason) << "}]}";
        extraJson = mj.str();
    } else if (action == "match-round") {
        auto matches = system.runMatchingRound();
        shouldSave = true;
        int matchedCount = 0;
        std::ostringstream mj;
        mj << "{\"matches\":[";
        for (int i = 0; i < matches.size(); ++i) {
            const auto& mr = matches[i];
            if (mr.matched) ++matchedCount;
            if (i > 0) mj << ",";
            mj << "{\"matched\":" << (mr.matched ? "true" : "false")
               << ",\"foodId\":" << mr.foodId
               << ",\"foodName\":" << jsonStr(mr.foodName)
               << ",\"orgId\":" << mr.orgId
               << ",\"orgName\":" << jsonStr(mr.orgName)
               << ",\"requestId\":" << mr.requestId
               << ",\"viaFailedRetryQueue\":" << (mr.viaFailedRetryQueue ? "true" : "false")
               << ",\"reason\":" << jsonStr(mr.reason) << "}";
        }
        mj << "]}";
        extraJson = mj.str();
        message = "Matching round complete: " + std::to_string(matchedCount) + " matched, " +
                  std::to_string(matches.size() - matchedCount) + " deferred.";
    } else if (action == "mark-delivery") {
        int foodId = safeStoi(getArg(argc, argv, "--food-id", "0"), 0);
        std::string outcome = getArg(argc, argv, "--outcome", "delivered");
        std::string notes = getArg(argc, argv, "--notes", "");
        bool delivered = (dsa::toLowerCopy(outcome) == "delivered");
        if (system.markDeliveryOutcome(foodId, delivered, notes, &err)) {
            shouldSave = true;
            message = delivered
                          ? "Confirmed! Boxes marked as picked up."
                          : "Marked as no-show — boxes restored to the live marketplace.";
        } else {
            ok = false;
            message = err;
        }
    } else if (action == "advance-time") {
        double hrs = safeStod(getArg(argc, argv, "--hours", "1.0"), 1.0);
        if (hrs <= 0.0) {
            ok = false;
            message = "Hours must be greater than 0.";
        } else {
            int expired = system.advanceTime(hrs);
            shouldSave = true;
            message = "Simulated +" + getArg(argc, argv, "--hours", "1.0") +
                      "h. Expired boxes removed: " + std::to_string(expired) + ".";
            extraJson = "{\"newlyExpiredCount\":" + std::to_string(expired) + "}";
        }
    } else if (action == "search-linear") {
        std::string field = getArg(argc, argv, "--field", "category");
        std::string query = getArg(argc, argv, "--query", "");
        auto res = system.searchByLinear(field, query);
        std::ostringstream sj;
        sj << "{\"mode\":\"linear\",\"records\":" << serializeFoodsArray(res.records)
           << ",\"metrics\":" << serializeMetrics(res.metrics) << "}";
        extraJson = sj.str();
        message = "Search completed.";
    } else if (action == "sort") {
        dsa::SortField sf = parseSortField(getArg(argc, argv, "--field", "priority"));
        auto res = system.sortFoods(sf);
        std::ostringstream sj;
        sj << "{\"mode\":\"sort\",\"records\":" << serializeFoodsArray(res.records)
           << ",\"metrics\":" << serializeMetrics(res.metrics) << "}";
        extraJson = sj.str();
        message = "Listings sorted.";
    } else {
        ok = false;
        errorCode = "UNKNOWN_ACTION";
        message = "Unknown action: " + action;
    }
    } catch (const std::exception& e) {
        ok = false;
        shouldSave = false;
        errorCode = "ENGINE_ERROR";
        message = std::string("Engine error: ") + e.what();
    }

    if (shouldSave) {
        if (!system.saveToDirectory(dataDir, &err)) {
            ok = false;
            errorCode = "DATA_WRITE_FAILED";
            message = "Operation succeeded in memory, but failed saving CSV: " + err;
        }
    }

    // Serialize full DSA snapshot
    const auto& foods = system.foods();
    const auto& orgs = system.organizations();
    const auto& heapNodes = system.priorityHeap().rawNodes();
    auto history = system.deliveryHistory().toArray();
    auto pendingQ = system.pendingRequests().toArray();
    auto failedQ = system.failedDeliveryQueue().toArray();
    auto alerts = system.getExpiringSoonAlerts(3.0);
    auto report = system.generateWasteReport();

    std::ostringstream out;
    out << std::fixed << std::setprecision(2);
    out << "{";
    out << "\"ok\":" << (ok ? "true" : "false") << ",";
    out << "\"message\":" << jsonStr(message) << ",";
    out << "\"errorCode\":" << (errorCode.empty() ? "null" : jsonStr(errorCode)) << ",";
    out << "\"simulationHour\":" << system.simulationHour() << ",";
    out << "\"actionResult\":" << extraJson << ",";

    out << "\"foods\":" << serializeFoodsArray(foods) << ",";

    out << "\"organizations\":[";
    for (int i = 0; i < orgs.size(); ++i) {
        if (i > 0) out << ",";
        out << "{\"orgId\":" << orgs[i].orgId
            << ",\"name\":" << jsonStr(orgs[i].name)
            << ",\"demandLevel\":" << orgs[i].demandLevel
            << ",\"distanceKm\":" << orgs[i].distanceKm
            << ",\"area\":" << jsonStr(orgs[i].area) << "}";
    }
    out << "],";

    const auto& orders = system.orders();
    out << "\"orders\":[";
    for (int i = 0; i < orders.size(); ++i) {
        if (i > 0) out << ",";
        const auto& ord = orders[i];
        out << "{\"orderId\":" << ord.orderId
            << ",\"foodId\":" << ord.foodId
            << ",\"orgId\":" << ord.orgId
            << ",\"customerName\":" << jsonStr(ord.customerName)
            << ",\"ownerId\":" << jsonStr(ord.ownerId)
            << ",\"portions\":" << ord.portions
            << ",\"totalOriginalPrice\":" << ord.totalOriginalPrice
            << ",\"totalPaidPrice\":" << ord.totalPaidPrice
            << ",\"pickupCode\":" << jsonStr(ord.pickupCode)
            << ",\"status\":" << jsonStr(models::statusToString(ord.status))
            << ",\"createdAtHour\":" << ord.createdAtHour
            << ",\"notes\":" << jsonStr(ord.notes) << "}";
    }
    out << "],";

    out << "\"minHeap\":{\"isValid\":" << (system.priorityHeap().isValidHeap() ? "true" : "false")
        << ",\"nodes\":[";
    for (int i = 0; i < heapNodes.size(); ++i) {
        if (i > 0) out << ",";
        const auto* f = system.getFoodById(heapNodes[i].foodId);
        out << "{\"index\":" << i
            << ",\"parentIndex\":" << (i == 0 ? -1 : (i - 1) / 2)
            << ",\"leftIndex\":" << (2 * i + 1 < heapNodes.size() ? 2 * i + 1 : -1)
            << ",\"rightIndex\":" << (2 * i + 2 < heapNodes.size() ? 2 * i + 2 : -1)
            << ",\"foodId\":" << heapNodes[i].foodId
            << ",\"foodName\":" << jsonStr(f ? f->name : "")
            << ",\"expiryHoursLeft\":" << (f ? f->expiryHoursLeft : 0.0)
            << ",\"priorityScore\":" << heapNodes[i].priorityScore << "}";
    }
    out << "]},";

    out << "\"deliveryHistoryList\":[";
    for (int i = 0; i < history.size(); ++i) {
        if (i > 0) out << ",";
        out << "{\"historyId\":" << history[i].historyId
            << ",\"foodId\":" << history[i].foodId
            << ",\"orgId\":" << history[i].orgId
            << ",\"status\":" << jsonStr(models::statusToString(history[i].status))
            << ",\"timestampHour\":" << history[i].timestampHour
            << ",\"notes\":" << jsonStr(history[i].notes) << "}";
    }
    out << "],";

    auto serializeQueue = [](const dsa::DynamicArray<models::FoodRequest>& q) {
        std::ostringstream qo;
        qo << std::fixed << std::setprecision(2) << "[";
        for (int i = 0; i < q.size(); ++i) {
            if (i > 0) qo << ",";
            qo << "{\"requestId\":" << q[i].requestId
               << ",\"orgId\":" << q[i].orgId
               << ",\"categoryNeeded\":" << jsonStr(q[i].categoryNeeded)
               << ",\"quantityNeeded\":" << q[i].quantityNeeded
               << ",\"createdAtHour\":" << q[i].createdAtHour
               << ",\"failedFoodId\":" << q[i].failedFoodId << "}";
        }
        qo << "]";
        return qo.str();
    };

    out << "\"pendingRequestsQueue\":" << serializeQueue(pendingQ) << ",";
    out << "\"failedDeliveryQueue\":" << serializeQueue(failedQ) << ",";
    out << "\"expiringAlerts\":" << serializeFoodsArray(alerts) << ",";

    out << "\"wasteReport\":{"
        << "\"totalFoodRecords\":" << report.totalFoodRecords << ","
        << "\"totalServingsDonated\":" << report.totalServingsDonated << ","
        << "\"totalServingsDelivered\":" << report.totalServingsDelivered << ","
        << "\"totalServingsExpired\":" << report.totalServingsExpired << ","
        << "\"totalServingsActive\":" << report.totalServingsActive << ","
        << "\"pendingCount\":" << report.pendingCount << ","
        << "\"assignedCount\":" << report.assignedCount << ","
        << "\"deliveredCount\":" << report.deliveredCount << ","
        << "\"failedCount\":" << report.failedCount << ","
        << "\"expiredCount\":" << report.expiredCount << ","
        << "\"expiringSoonCount\":" << report.expiringSoonCount << ","
        << "\"rescueRatePercent\":" << report.rescueRatePercent << ","
        << "\"totalOriginalValue\":" << report.totalOriginalValue << ","
        << "\"totalRescuedRevenue\":" << report.totalRescuedRevenue << ","
        << "\"totalCustomerSavings\":" << report.totalCustomerSavings
        << "}";
    out << "}\n";

    std::cout << out.str();
    return 0;
}
