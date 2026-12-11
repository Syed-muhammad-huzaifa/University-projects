#ifndef FOODLOOP_TYPES_HPP
#define FOODLOOP_TYPES_HPP

#include <string>

namespace foodloop::models {

enum class FoodStatus {
    Pending = 0,
    Assigned = 1,
    Delivered = 2,
    Failed = 3,
    Expired = 4
};

inline std::string statusToString(FoodStatus status) {
    switch (status) {
        case FoodStatus::Pending: return "Pending";
        case FoodStatus::Assigned: return "Assigned";
        case FoodStatus::Delivered: return "Delivered";
        case FoodStatus::Failed: return "Failed";
        case FoodStatus::Expired: return "Expired";
    }
    return "Pending";
}

inline FoodStatus stringToStatus(const std::string& str) {
    if (str == "Assigned") return FoodStatus::Assigned;
    if (str == "Delivered") return FoodStatus::Delivered;
    if (str == "Failed") return FoodStatus::Failed;
    if (str == "Expired") return FoodStatus::Expired;
    return FoodStatus::Pending;
}

struct ScoreBreakdown {
    double expiryScore = 0.0;       // E (0-100, lower = more urgent)
    double quantityScore = 0.0;     // Q (0-100, lower = larger quantity)
    double demandScore = 0.0;       // D (0-100, lower = higher demand)
    double feasibilityScore = 0.0;  // F (0-100, lower = shorter distance)
    double totalScore = 0.0;        // 0.50*E + 0.20*Q + 0.20*D + 0.10*F
};

struct FoodRecord {
    int foodId = 0;
    std::string name;
    std::string category;
    int quantity = 0;            // remaining available portions/boxes
    int initialQuantity = 0;     // original portions listed
    int expiredQuantity = 0;     // portions that expired unclaimed
    double expiryHoursLeft = 0.0;
    std::string donor;           // restaurant, cafe, bakery, supermarket
    std::string area;
    double originalPrice = 0.0;  // original retail price per box/portion
    double discountedPrice = 0.0;// rescue discounted price per box/portion
    FoodStatus status = FoodStatus::Pending;
    double priorityScore = 0.0;
    ScoreBreakdown breakdown;
    int assignedOrgId = -1;
    std::string buyerName;       // latest customer name (when fully assigned)
    std::string pickupCode;      // latest pickup code
    int attemptCount = 0;
    double createdAtHour = 0.0;

    double discountPercent() const {
        if (originalPrice <= 0.0) return 0.0;
        double pct = ((originalPrice - discountedPrice) / originalPrice) * 100.0;
        return pct < 0.0 ? 0.0 : pct;
    }
};

struct OrderRecord {
    int orderId = 0;
    int foodId = 0;
    int orgId = -1;              // >0 if welfare shelter dispatch, -1 if customer purchase
    std::string customerName;
    std::string ownerId;         // account id of the shopper who placed the order ("" for shelters / legacy rows)
    int portions = 0;
    double totalOriginalPrice = 0.0;
    double totalPaidPrice = 0.0;
    std::string pickupCode;
    FoodStatus status = FoodStatus::Assigned;
    double createdAtHour = 0.0;
    std::string notes;
};

struct OrganizationRecord {
    int orgId = 0;
    std::string name;
    int demandLevel = 50;        // 1 to 100
    double distanceKm = 5.0;     // distance in km
    std::string area;
};

struct FoodRequest {
    int requestId = 0;
    int orgId = 0;
    std::string categoryNeeded;  // e.g. "Bread", "Cooked", "Any"
    int quantityNeeded = 0;
    double createdAtHour = 0.0;
    int failedFoodId = -1;       // >= 0 when placed into failed-delivery retry queue
};

struct DeliveryHistoryEntry {
    int historyId = 0;
    int foodId = 0;
    int orgId = -1;
    FoodStatus status = FoodStatus::Pending;
    double timestampHour = 0.0;
    std::string notes;
};

struct WasteReport {
    int totalFoodRecords = 0;
    int totalServingsDonated = 0;
    int totalServingsDelivered = 0;
    int totalServingsExpired = 0;
    int totalServingsActive = 0;
    int pendingCount = 0;
    int assignedCount = 0;
    int deliveredCount = 0;
    int failedCount = 0;
    int expiredCount = 0;
    int expiringSoonCount = 0;   // pending/assigned items with <= 3.0 hours left
    double rescueRatePercent = 0.0;
    double totalOriginalValue = 0.0;
    double totalRescuedRevenue = 0.0;
    double totalCustomerSavings = 0.0;
};

}  // namespace foodloop::models

#endif
