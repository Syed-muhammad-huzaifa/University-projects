#ifndef FOODLOOP_SYSTEM_HPP
#define FOODLOOP_SYSTEM_HPP

#include "../dsa/Algorithms.hpp"
#include "../dsa/DynamicArray.hpp"
#include "../dsa/LinkedList.hpp"
#include "../dsa/MinHeap.hpp"
#include "../dsa/Queue.hpp"
#include "../models/FoodLoopTypes.hpp"
#include <string>

namespace foodloop::core {

struct MatchResult {
    bool matched = false;
    int foodId = -1;
    std::string foodName;
    int orgId = -1;
    std::string orgName;
    int requestId = -1;
    bool viaFailedRetryQueue = false;
    std::string reason;
};

struct SearchSortResult {
    dsa::DynamicArray<models::FoodRecord> records;
    dsa::AlgorithmMetrics metrics;
};

class FoodLoopSystem {
private:
    dsa::DynamicArray<models::FoodRecord> foods_;
    dsa::DynamicArray<models::OrganizationRecord> orgs_;
    dsa::DynamicArray<models::OrderRecord> orders_;
    dsa::MinHeap priorityHeap_;
    dsa::SinglyLinkedList<models::DeliveryHistoryEntry> deliveryHistory_;
    dsa::Queue<models::FoodRequest> pendingRequests_;
    dsa::Queue<models::FoodRequest> failedDeliveryQueue_;

    double simulationHour_ = 0.0;
    int nextFoodId_ = 1;
    int nextOrgId_ = 1;
    int nextRequestId_ = 1;
    int nextHistoryId_ = 1;
    int nextOrderId_ = 1;

    int findFoodIndexById(int foodId) const;
    int findOrgIndexById(int orgId) const;
    int findOrderIndexById(int orderId) const;
    bool hasActiveOrdersForFood(int foodId) const;
    void appendHistory(int foodId, int orgId, models::FoodStatus status, const std::string& notes);
    void rebuildPriorityHeap();
    bool isSuitableMatch(const models::FoodRecord& food,
                         const models::OrganizationRecord& org,
                         const std::string& categoryNeeded,
                         int quantityNeeded) const;

public:
    FoodLoopSystem() = default;

    // Core operations
    int addSurplusFood(const std::string& name,
                       const std::string& category,
                       int quantity,
                       double expiryHoursLeft,
                       const std::string& donor,
                       const std::string& area,
                       std::string* errorOut = nullptr,
                       double originalPrice = 0.0,
                       double discountedPrice = 0.0);

    bool claimFoodForCustomer(int foodId,
                              const std::string& buyerName,
                              const std::string& notes = "",
                              std::string* pickupCodeOut = nullptr,
                              std::string* errorOut = nullptr,
                              int portions = 0,
                              const std::string& ownerId = "");

    bool markOrderOutcome(int orderId,
                          bool delivered,
                          const std::string& notes = "",
                          std::string* errorOut = nullptr);

    int registerOrganization(const std::string& name,
                             int demandLevel,
                             double distanceKm,
                             const std::string& area,
                             std::string* errorOut = nullptr);

    int submitFoodRequest(int orgId,
                          const std::string& categoryNeeded,
                          int quantityNeeded,
                          std::string* errorOut = nullptr);

    // Expiry & simulation clock
    int processExpiry();
    int advanceTime(double hours);
    dsa::DynamicArray<models::FoodRecord> getExpiringSoonAlerts(double thresholdHours = 3.0) const;

    // Matching & delivery lifecycle
    MatchResult matchNextUrgentFood();
    dsa::DynamicArray<MatchResult> runMatchingRound();
    bool markDeliveryOutcome(int foodId,
                             bool delivered,
                             const std::string& notes = "",
                             std::string* errorOut = nullptr);

    // Search & Sort (uses manual algorithms)
    SearchSortResult searchByLinear(const std::string& field, const std::string& query) const;
    SearchSortResult sortFoods(dsa::SortField field) const;

    // Reporting
    models::WasteReport generateWasteReport() const;

    // Persistence (.csv/.txt files)
    // saveToDirectory writes every file atomically (temp file + rename), so a crash
    // can never leave a half-written CSV behind.
    // loadFromDirectory never throws: a missing directory or a corrupted row is
    // reported through errorOut and leaves the system empty.
    static bool hasSavedData(const std::string& dirPath);
    bool saveToDirectory(const std::string& dirPath, std::string* errorOut = nullptr) const;
    bool loadFromDirectory(const std::string& dirPath, std::string* errorOut = nullptr);

    // Seed sample scenario & reset
    void clearAll();
    void loadSampleData();

    // Inspection getters (for Console & JSON Bridge)
    double simulationHour() const { return simulationHour_; }
    const dsa::DynamicArray<models::FoodRecord>& foods() const { return foods_; }
    const dsa::DynamicArray<models::OrganizationRecord>& organizations() const { return orgs_; }
    const dsa::DynamicArray<models::OrderRecord>& orders() const { return orders_; }
    const dsa::MinHeap& priorityHeap() const { return priorityHeap_; }
    const dsa::SinglyLinkedList<models::DeliveryHistoryEntry>& deliveryHistory() const { return deliveryHistory_; }
    const dsa::Queue<models::FoodRequest>& pendingRequests() const { return pendingRequests_; }
    const dsa::Queue<models::FoodRequest>& failedDeliveryQueue() const { return failedDeliveryQueue_; }

    const models::FoodRecord* getFoodById(int foodId) const;
    const models::OrganizationRecord* getOrgById(int orgId) const;
};

}  // namespace foodloop::core

#endif
