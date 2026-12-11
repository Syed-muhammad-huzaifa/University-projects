#include "../include/core/FoodLoopSystem.hpp"
#include "../include/core/ScoringEngine.hpp"
#include "../include/dsa/Algorithms.hpp"
#include "../include/dsa/DynamicArray.hpp"
#include "../include/dsa/LinkedList.hpp"
#include "../include/dsa/MinHeap.hpp"
#include "../include/dsa/Queue.hpp"
#include <cassert>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <stdexcept>

using namespace foodloop;

namespace {

int testsPassed = 0;

#define ASSERT_TRUE(cond)                                                               \
    do {                                                                                \
        if (!(cond)) {                                                                  \
            std::cerr << "FAILED at line " << __LINE__ << ": " << #cond << "\n";       \
            std::exit(1);                                                               \
        }                                                                               \
    } while (0)

void testDynamicArray() {
    dsa::DynamicArray<int> arr(2);
    ASSERT_TRUE(arr.empty());
    ASSERT_TRUE(arr.capacity() == 2);

    for (int i = 0; i < 20; ++i) {
        arr.pushBack(i * 10);
    }
    ASSERT_TRUE(arr.size() == 20);
    ASSERT_TRUE(arr.capacity() >= 20);
    ASSERT_TRUE(arr[0] == 0);
    ASSERT_TRUE(arr[19] == 190);

    arr.removeAt(5);  // removes 50
    ASSERT_TRUE(arr.size() == 19);
    ASSERT_TRUE(arr[5] == 60);

    arr.popBack();
    ASSERT_TRUE(arr.size() == 18);

    bool threw = false;
    try {
        (void)arr[99];
    } catch (const std::out_of_range&) {
        threw = true;
    }
    ASSERT_TRUE(threw);
    ++testsPassed;
}

void testMinHeap() {
    dsa::MinHeap heap;
    ASSERT_TRUE(heap.empty());

    // Empty extract/peek throws
    bool threw = false;
    try {
        heap.extractMin();
    } catch (const std::runtime_error&) {
        threw = true;
    }
    ASSERT_TRUE(threw);

    // Insert out of order + equal scores
    heap.insert(1, 45.0);
    heap.insert(2, 12.5);
    heap.insert(3, 80.0);
    heap.insert(4, 12.5);  // tie with id=2; id=2 must win
    heap.insert(5, 5.25);
    ASSERT_TRUE(heap.isValidHeap());
    ASSERT_TRUE(heap.peekMin().foodId == 5);

    ASSERT_TRUE(heap.extractMin().foodId == 5);
    ASSERT_TRUE(heap.isValidHeap());
    ASSERT_TRUE(heap.extractMin().foodId == 2);
    ASSERT_TRUE(heap.extractMin().foodId == 4);
    ASSERT_TRUE(heap.extractMin().foodId == 1);
    ASSERT_TRUE(heap.extractMin().foodId == 3);
    ASSERT_TRUE(heap.empty());

    // Test buildHeap O(n), updatePriority, and removeByFoodId
    dsa::DynamicArray<dsa::HeapNode> bulk;
    bulk.pushBack(dsa::HeapNode(10, 50.0));
    bulk.pushBack(dsa::HeapNode(11, 20.0));
    bulk.pushBack(dsa::HeapNode(12, 35.0));
    bulk.pushBack(dsa::HeapNode(13, 10.0));
    bulk.pushBack(dsa::HeapNode(14, 90.0));
    heap.buildHeap(bulk);
    ASSERT_TRUE(heap.isValidHeap());
    ASSERT_TRUE(heap.peekMin().foodId == 13);

    ASSERT_TRUE(heap.updatePriority(14, 2.0));
    ASSERT_TRUE(heap.isValidHeap());
    ASSERT_TRUE(heap.peekMin().foodId == 14);

    ASSERT_TRUE(heap.removeByFoodId(14));
    ASSERT_TRUE(heap.isValidHeap());
    ASSERT_TRUE(heap.peekMin().foodId == 13);
    ASSERT_TRUE(!heap.contains(14));
    ++testsPassed;
}

void testLinkedList() {
    dsa::SinglyLinkedList<int> list;
    ASSERT_TRUE(list.empty());
    list.insertAtEnd(10);
    list.insertAtEnd(20);
    list.insertAtEnd(30);
    list.insertAtEnd(40);
    ASSERT_TRUE(list.count() == 4);

    // Delete middle
    ASSERT_TRUE(list.deleteWhere([](int x) { return x == 20; }));
    // Delete head
    ASSERT_TRUE(list.deleteWhere([](int x) { return x == 10; }));
    // Delete tail
    ASSERT_TRUE(list.deleteWhere([](int x) { return x == 40; }));
    // Delete non-existent
    ASSERT_TRUE(!list.deleteWhere([](int x) { return x == 999; }));

    ASSERT_TRUE(list.count() == 1);
    auto arr = list.toArray();
    ASSERT_TRUE(arr[0] == 30);
    ++testsPassed;
}

void testQueue() {
    dsa::Queue<int> q(3);
    ASSERT_TRUE(q.isEmpty());
    q.enqueue(1);
    q.enqueue(2);
    ASSERT_TRUE(q.dequeue() == 1);
    q.enqueue(3);
    q.enqueue(4);  // forces circular wrap/resize
    q.enqueue(5);
    ASSERT_TRUE(q.size() == 4);
    ASSERT_TRUE(q.front() == 2);
    ASSERT_TRUE(q.dequeue() == 2);
    ASSERT_TRUE(q.dequeue() == 3);
    ASSERT_TRUE(q.dequeue() == 4);
    ASSERT_TRUE(q.dequeue() == 5);
    ASSERT_TRUE(q.isEmpty());

    bool threw = false;
    try {
        q.dequeue();
    } catch (const std::runtime_error&) {
        threw = true;
    }
    ASSERT_TRUE(threw);
    ++testsPassed;
}

void testScoringAndAlgorithms() {
    dsa::DynamicArray<models::OrganizationRecord> orgs;
    models::OrganizationRecord org;
    org.orgId = 1;
    org.name = "City Shelter";
    org.demandLevel = 80;
    org.distanceKm = 4.0;
    org.area = "Saddar";
    orgs.pushBack(org);

    // Proposal example: bread with 2h left vs packaged biscuits with 72h left & large qty
    models::FoodRecord bread;
    bread.foodId = 1;
    bread.name = "Tray of Bread";
    bread.category = "Bread";
    bread.quantity = 30;
    bread.expiryHoursLeft = 2.0;
    bread.area = "Saddar";

    models::FoodRecord biscuits;
    biscuits.foodId = 2;
    biscuits.name = "Packaged Biscuits";
    biscuits.category = "Packaged";
    biscuits.quantity = 200;
    biscuits.expiryHoursLeft = 72.0;
    biscuits.area = "Saddar";

    auto breadScore = core::ScoringEngine::computeScore(bread, orgs);
    auto biscuitScore = core::ScoringEngine::computeScore(biscuits, orgs);
    ASSERT_TRUE(breadScore.totalScore < biscuitScore.totalScore);

    // Test Merge Sort, Linear Search, Binary Search
    dsa::DynamicArray<models::FoodRecord> records;
    models::FoodRecord f3;
    f3.foodId = 3; f3.name = "Milk"; f3.category = "Dairy"; f3.quantity = 50; f3.expiryHoursLeft = 6.0; f3.priorityScore = 25.0; f3.donor = "Metro";
    bread.priorityScore = breadScore.totalScore;
    biscuits.priorityScore = biscuitScore.totalScore;

    records.pushBack(biscuits);
    records.pushBack(f3);
    records.pushBack(bread);

    auto byId = records;
    dsa::mergeSortFoods(byId, dsa::SortField::FoodId);
    ASSERT_TRUE(byId[0].foodId == 1 && byId[1].foodId == 2 && byId[2].foodId == 3);

    auto byExp = records;
    dsa::mergeSortFoods(byExp, dsa::SortField::Expiry);
    ASSERT_TRUE(byExp[0].foodId == 1 && byExp[1].foodId == 3 && byExp[2].foodId == 2);

    ASSERT_TRUE(dsa::binarySearchById(byId, 3) == 2);
    ASSERT_TRUE(dsa::binarySearchById(byId, 999) == -1);

    auto dairyMatches = dsa::linearSearchFoods(records, "category", "dairy");
    ASSERT_TRUE(dairyMatches.size() == 1 && dairyMatches[0].foodId == 3);
    ++testsPassed;
}

void testEndToEndFoodLoopWorkflow() {
    core::FoodLoopSystem sys;
    std::string err;

    // Validation checks
    ASSERT_TRUE(sys.addSurplusFood("", "Bread", 10, 2.0, "Donor", "Clifton", &err) == -1);
    ASSERT_TRUE(sys.addSurplusFood("Bread", "Bread", 0, 2.0, "Donor", "Clifton", &err) == -1);
    ASSERT_TRUE(sys.addSurplusFood("Bread", "Bread", 10, -1.0, "Donor", "Clifton", &err) == -1);
    ASSERT_TRUE(sys.addSurplusFood("Bread", "Bread", 10, 2.0, "Donor", "Clifton", &err, 500.0, 900.0) == -1);

    int o1 = sys.registerOrganization("Org Alpha", 90, 3.0, "Saddar", &err);
    int o2 = sys.registerOrganization("Org Beta", 75, 5.0, "Clifton", &err);
    ASSERT_TRUE(o1 > 0 && o2 > 0);

    int f1 = sys.addSurplusFood("Urgent Sandwiches", "Cooked", 35, 1.8, "Cafe X", "Saddar", &err);
    int f2 = sys.addSurplusFood("Dry Pasta Boxes", "Packaged", 100, 48.0, "Mart Y", "Clifton", &err);
    int f3 = sys.addSurplusFood("Expiring Milk", "Dairy", 40, 0.4, "Dairy Z", "Saddar", &err);
    ASSERT_TRUE(f1 > 0 && f2 > 0 && f3 > 0);
    ASSERT_TRUE(sys.priorityHeap().isValidHeap());

    // Most urgent should be f3 (0.4h)
    ASSERT_TRUE(sys.priorityHeap().peekMin().foodId == f3);

    // Enqueue FIFO requests
    int r1 = sys.submitFoodRequest(o1, "Dairy", 40, &err);
    int r2 = sys.submitFoodRequest(o2, "Cooked", 35, &err);
    ASSERT_TRUE(r1 > 0 && r2 > 0);

    // Match top item (f3 -> o1 via r1)
    auto m1 = sys.matchNextUrgentFood();
    ASSERT_TRUE(m1.matched && m1.foodId == f3 && m1.orgId == o1 && m1.requestId == r1);
    ASSERT_TRUE(sys.getFoodById(f3)->status == models::FoodStatus::Assigned);

    // Mark f3 as Failed -> re-enters MinHeap & failedDeliveryQueue
    ASSERT_TRUE(sys.markDeliveryOutcome(f3, false, "Org Alpha closed", &err));
    ASSERT_TRUE(sys.getFoodById(f3)->status == models::FoodStatus::Failed);
    ASSERT_TRUE(sys.priorityHeap().contains(f3));
    ASSERT_TRUE(sys.failedDeliveryQueue().size() == 1);

    // Reassign f3 -> should route to o2 (avoiding o1 that just failed)
    auto m2 = sys.matchNextUrgentFood();
    ASSERT_TRUE(m2.matched && m2.foodId == f3 && m2.orgId == o2 && m2.viaFailedRetryQueue);
    ASSERT_TRUE(sys.markDeliveryOutcome(f3, true, "Delivered to Org Beta", &err));
    ASSERT_TRUE(sys.getFoodById(f3)->status == models::FoodStatus::Delivered);

    // Advance time by 2.0h -> f1 (1.8h) must expire!
    int expired = sys.advanceTime(2.0);
    ASSERT_TRUE(expired == 1);
    ASSERT_TRUE(sys.getFoodById(f1)->status == models::FoodStatus::Expired);

    auto report = sys.generateWasteReport();
    ASSERT_TRUE(report.totalServingsDelivered == 40);
    ASSERT_TRUE(report.totalServingsExpired == 35);
    ASSERT_TRUE(report.totalServingsActive == 100);

    // Save & reload CSV persistence round-trip
    std::string tmpDir = "./tmp_test_data";
    ASSERT_TRUE(sys.saveToDirectory(tmpDir, &err));

    core::FoodLoopSystem reloaded;
    ASSERT_TRUE(reloaded.loadFromDirectory(tmpDir, &err));
    ASSERT_TRUE(reloaded.foods().size() == sys.foods().size());
    ASSERT_TRUE(reloaded.organizations().size() == sys.organizations().size());
    ASSERT_TRUE(reloaded.deliveryHistory().count() == sys.deliveryHistory().count());
    ASSERT_TRUE(reloaded.priorityHeap().isValidHeap());
    ASSERT_TRUE(reloaded.generateWasteReport().totalServingsDelivered == 40);

    // Marketplace multi-portion customer reservation, savings tracking, and no-show relisting
    int f4 = reloaded.addSurplusFood("Cafe Pastry Box", "Bakery", 4, 2.0, "Espresso Cafe", "Clifton", &err, 1600.0, 450.0);
    ASSERT_TRUE(f4 > 0);
    std::string pickupCode1;
    ASSERT_TRUE(reloaded.claimFoodForCustomer(f4, "Ayesha Siddiqui", "Box 1-2", &pickupCode1, &err, 2));
    ASSERT_TRUE(!pickupCode1.empty());
    ASSERT_TRUE(reloaded.getFoodById(f4)->quantity == 2);
    ASSERT_TRUE(reloaded.getFoodById(f4)->status == models::FoodStatus::Pending);
    ASSERT_TRUE(reloaded.priorityHeap().contains(f4));

    std::string pickupCode2;
    ASSERT_TRUE(reloaded.claimFoodForCustomer(f4, "Bilal Khan", "Box 3", &pickupCode2, &err, 1));
    ASSERT_TRUE(reloaded.getFoodById(f4)->quantity == 1);

    // Confirm first order (2 boxes * (1600 - 450) = 2300 savings)
    int order1Id = reloaded.orders()[reloaded.orders().size() - 2].orderId;
    int order2Id = reloaded.orders()[reloaded.orders().size() - 1].orderId;
    ASSERT_TRUE(reloaded.markOrderOutcome(order1Id, true, "Picked up", &err));
    ASSERT_TRUE(reloaded.generateWasteReport().totalCustomerSavings == 2300.0);

    // Mark second order as no-show -> restores 1 box back to listing (1 -> 2 remaining)
    ASSERT_TRUE(reloaded.markOrderOutcome(order2Id, false, "No show", &err));
    ASSERT_TRUE(reloaded.getFoodById(f4)->quantity == 2);
    ASSERT_TRUE(reloaded.priorityHeap().contains(f4));

    std::filesystem::remove_all(tmpDir);
    ++testsPassed;
}

// Randomised stress test: the heap must stay valid AND its position index must
// stay consistent through thousands of mixed insert/update/remove/extract calls.
void testMinHeapPositionIndexStress() {
    dsa::MinHeap heap;
    unsigned long long state = 42;
    auto next = [&state]() {
        state = state * 6364136223846793005ULL + 1442695040888963407ULL;
        return static_cast<unsigned int>(state >> 33);
    };

    int liveCount = 0;
    bool present[256] = {false};
    for (int step = 0; step < 4000; ++step) {
        int id = static_cast<int>(next() % 200) + 1;
        double score = static_cast<double>(next() % 10000) / 100.0;
        switch (next() % 4) {
            case 0:
            case 1:
                if (!present[id]) {
                    present[id] = true;
                    ++liveCount;
                }
                heap.insert(id, score);  // insert-or-update
                break;
            case 2:
                if (present[id]) {
                    ASSERT_TRUE(heap.removeByFoodId(id));
                    present[id] = false;
                    --liveCount;
                } else {
                    ASSERT_TRUE(!heap.removeByFoodId(id));
                }
                break;
            default:
                if (!heap.empty()) {
                    dsa::HeapNode top = heap.extractMin();
                    ASSERT_TRUE(present[top.foodId]);
                    present[top.foodId] = false;
                    --liveCount;
                }
                break;
        }
        ASSERT_TRUE(heap.isValidHeap());
        ASSERT_TRUE(heap.isIndexConsistent());
        ASSERT_TRUE(heap.size() == liveCount);
    }

    // Draining must yield non-decreasing scores (heap sort order).
    double previous = -1.0;
    while (!heap.empty()) {
        dsa::HeapNode n = heap.extractMin();
        ASSERT_TRUE(n.priorityScore >= previous);
        previous = n.priorityScore;
    }
    ASSERT_TRUE(heap.isIndexConsistent());

    // buildHeap collapses duplicate ids, keeping the more urgent score.
    dsa::DynamicArray<dsa::HeapNode> dup;
    dup.pushBack(dsa::HeapNode(7, 50.0));
    dup.pushBack(dsa::HeapNode(7, 10.0));
    dup.pushBack(dsa::HeapNode(8, 30.0));
    heap.buildHeap(dup);
    ASSERT_TRUE(heap.size() == 2);
    ASSERT_TRUE(heap.peekMin().foodId == 7 && heap.peekMin().priorityScore == 10.0);
    ASSERT_TRUE(heap.isValidHeap() && heap.isIndexConsistent());
    ++testsPassed;
}

void testPersistenceSafety() {
    namespace fs = std::filesystem;
    const std::string dir = "./tmp_test_persistence";
    fs::remove_all(dir);
    std::string err;

    ASSERT_TRUE(!core::FoodLoopSystem::hasSavedData(dir));
    core::FoodLoopSystem missing;
    ASSERT_TRUE(!missing.loadFromDirectory(dir, &err));

    core::FoodLoopSystem sys;
    sys.registerOrganization("Org", 80, 3.0, "Clifton", &err);
    int food = sys.addSurplusFood("Box", "Bakery", 5, 3.0, "Donor", "Clifton", &err, 1000.0, 300.0);
    std::string code;
    ASSERT_TRUE(sys.claimFoodForCustomer(food, "Sara", "note", &code, &err, 2, "usr-abc-123"));
    ASSERT_TRUE(sys.saveToDirectory(dir, &err));

    // Atomic writes must not leave temp files behind.
    for (const auto& entry : fs::directory_iterator(dir)) {
        ASSERT_TRUE(entry.path().extension() != ".tmp");
    }

    // Owner id survives a save/load round trip.
    core::FoodLoopSystem reloaded;
    ASSERT_TRUE(reloaded.loadFromDirectory(dir, &err));
    ASSERT_TRUE(reloaded.orders().size() == 1);
    ASSERT_TRUE(reloaded.orders()[0].ownerId == "usr-abc-123");
    ASSERT_TRUE(reloaded.priorityHeap().isIndexConsistent());

    // Legacy 11-column orders.csv (written before ownerId existed) still loads.
    {
        std::ofstream out(dir + "/orders.csv", std::ios::trunc);
        out << "1|1|-1|Sara|2|2000|600|FL-101|Assigned|0|note\n";
    }
    core::FoodLoopSystem legacy;
    ASSERT_TRUE(legacy.loadFromDirectory(dir, &err));
    ASSERT_TRUE(legacy.orders().size() == 1 && legacy.orders()[0].ownerId.empty());

    // A corrupted row is reported precisely, never throws, and leaves the system empty.
    {
        std::ofstream out(dir + "/foods.csv", std::ios::trunc);
        out << "1|Box|Bakery|not-a-number|3.0|Donor|Clifton|Pending|10|-1|0|0\n";
    }
    core::FoodLoopSystem corrupt;
    ASSERT_TRUE(!corrupt.loadFromDirectory(dir, &err));
    ASSERT_TRUE(err.find("foods.csv") != std::string::npos);
    ASSERT_TRUE(err.find("line 1") != std::string::npos);
    ASSERT_TRUE(corrupt.foods().size() == 0);

    // A truncated row (too few columns) is also corruption, not silently skipped.
    {
        std::ofstream out(dir + "/foods.csv", std::ios::trunc);
        out << "1|Box|Bakery\n";
    }
    core::FoodLoopSystem truncated;
    ASSERT_TRUE(!truncated.loadFromDirectory(dir, &err));

    fs::remove_all(dir);
    ++testsPassed;
}

}  // namespace

int main() {
    testDynamicArray();
    testMinHeap();
    testMinHeapPositionIndexStress();
    testLinkedList();
    testQueue();
    testScoringAndAlgorithms();
    testEndToEndFoodLoopWorkflow();
    testPersistenceSafety();

    std::cout << "ALL " << testsPassed << " C++ DSA & E2E TEST SUITES PASSED!\n";
    return 0;
}
