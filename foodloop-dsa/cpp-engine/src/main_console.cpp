#include "../include/core/FoodLoopSystem.hpp"
#include <iomanip>
#include <iostream>
#include <limits>
#include <string>

using namespace foodloop;

namespace {

void clearCin() {
    std::cin.clear();
    std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\n');
}

int readInt(const std::string& prompt) {
    int val;
    while (true) {
        std::cout << prompt;
        if (std::cin >> val) {
            clearCin();
            return val;
        }
        std::cout << "  [Invalid number] Please try again.\n";
        clearCin();
    }
}

double readDouble(const std::string& prompt) {
    double val;
    while (true) {
        std::cout << prompt;
        if (std::cin >> val) {
            clearCin();
            return val;
        }
        std::cout << "  [Invalid number] Please try again.\n";
        clearCin();
    }
}

std::string readLine(const std::string& prompt) {
    std::cout << prompt;
    std::string line;
    std::getline(std::cin, line);
    return line;
}

void printFoodTable(const dsa::DynamicArray<models::FoodRecord>& list) {
    if (list.empty()) {
        std::cout << "  (No food records)\n";
        return;
    }
    std::cout << std::left
              << std::setw(4) << "ID"
              << std::setw(26) << "Name"
              << std::setw(14) << "Category"
              << std::setw(6) << "Qty"
              << std::setw(8) << "Exp(h)"
              << std::setw(9) << "Score"
              << std::setw(11) << "Status"
              << std::setw(18) << "Donor" << "\n";
    std::cout << std::string(96, '-') << "\n";
    for (int i = 0; i < list.size(); ++i) {
        const auto& f = list[i];
        std::cout << std::left
                  << std::setw(4) << f.foodId
                  << std::setw(26) << f.name.substr(0, 24)
                  << std::setw(14) << f.category.substr(0, 12)
                  << std::setw(6) << f.quantity
                  << std::setw(8) << std::fixed << std::setprecision(1) << f.expiryHoursLeft
                  << std::setw(9) << std::fixed << std::setprecision(2) << f.priorityScore
                  << std::setw(11) << models::statusToString(f.status)
                  << std::setw(18) << f.donor.substr(0, 16) << "\n";
    }
}

void printMenu(double simHour, int heapSize, int alertsCount) {
    std::cout << "\n============================================================\n";
    std::cout << "  FoodLoop - Intelligent Food Rescue & Redistribution (C++)\n";
    std::cout << "  Clock: " << std::fixed << std::setprecision(1) << simHour
              << "h | Heap Items: " << heapSize
              << " | Expiry Alerts: " << alertsCount << "\n";
    std::cout << "============================================================\n";
    std::cout << "  1.  Add Surplus Food Record\n";
    std::cout << "  2.  Register Welfare Organization\n";
    std::cout << "  3.  Submit Organization Food Request (FIFO Queue)\n";
    std::cout << "  4.  View Min Heap Priority Order & Top Urgent Item\n";
    std::cout << "  5.  Run Matching Round (Extract Min + FIFO Match)\n";
    std::cout << "  6.  Mark Delivery Outcome (Delivered / Failed)\n";
    std::cout << "  7.  Advance Simulation Clock & Process Expiry\n";
    std::cout << "  8.  View Delivery History (Linked List)\n";
    std::cout << "  9.  Search & Sort Food Records (Linear Search / Merge Sort)\n";
    std::cout << "  10. View Food Waste Summary Report\n";
    std::cout << "  11. Save / Load Data Files (.csv/.txt)\n";
    std::cout << "  12. Load Sample Dataset\n";
    std::cout << "  0.  Exit\n";
    std::cout << "------------------------------------------------------------\n";
}

}  // namespace

int main() {
    core::FoodLoopSystem system;
    const std::string dataDir = "../data";
    std::string err;
    if (system.loadFromDirectory(dataDir, &err)) {
        std::cout << "[Loaded existing FoodLoop dataset from " << dataDir << "]\n";
    } else {
        system.loadSampleData();
        std::cout << "[Initialized with sample FoodLoop dataset]\n";
    }

    while (true) {
        auto alerts = system.getExpiringSoonAlerts(3.0);
        printMenu(system.simulationHour(), system.priorityHeap().size(), alerts.size());
        int choice = readInt("Select option: ");

        if (choice == 0) {
            system.saveToDirectory(dataDir);
            std::cout << "Saved state to " << dataDir << ". Goodbye!\n";
            break;
        }

        switch (choice) {
            case 1: {
                std::string name = readLine("Food name: ");
                std::string cat = readLine("Category (Bread/Cooked Meals/Produce/Dairy/Packaged): ");
                int qty = readInt("Quantity (servings): ");
                double exp = readDouble("Expiry time (hours remaining): ");
                std::string donor = readLine("Donor name: ");
                std::string area = readLine("Location area: ");
                int id = system.addSurplusFood(name, cat, qty, exp, donor, area, &err);
                if (id > 0) {
                    std::cout << "Added Food ID #" << id << " and inserted into Min Heap.\n";
                } else {
                    std::cout << "Error: " << err << "\n";
                }
                break;
            }
            case 2: {
                std::string name = readLine("Organization name: ");
                int demand = readInt("Demand level (1-100): ");
                double dist = readDouble("Distance (km): ");
                std::string area = readLine("Area: ");
                int id = system.registerOrganization(name, demand, dist, area, &err);
                if (id > 0) {
                    std::cout << "Registered Organization ID #" << id << ".\n";
                } else {
                    std::cout << "Error: " << err << "\n";
                }
                break;
            }
            case 3: {
                const auto& orgs = system.organizations();
                for (int i = 0; i < orgs.size(); ++i) {
                    std::cout << "  [" << orgs[i].orgId << "] " << orgs[i].name
                              << " (Demand: " << orgs[i].demandLevel
                              << ", Dist: " << orgs[i].distanceKm << " km)\n";
                }
                int orgId = readInt("Organization ID: ");
                std::string cat = readLine("Food category needed (or 'Any'): ");
                int qty = readInt("Quantity needed (servings): ");
                int reqId = system.submitFoodRequest(orgId, cat, qty, &err);
                if (reqId > 0) {
                    std::cout << "Enqueued Request #" << reqId << " into FIFO Queue.\n";
                } else {
                    std::cout << "Error: " << err << "\n";
                }
                break;
            }
            case 4: {
                if (system.priorityHeap().empty()) {
                    std::cout << "Min Heap is currently empty.\n";
                } else {
                    auto top = system.priorityHeap().peekMin();
                    const auto* f = system.getFoodById(top.foodId);
                    std::cout << "Top Urgent Item (peekMin O(1)): Food #" << top.foodId
                              << (f ? (" - " + f->name) : "")
                              << " | Priority Score: " << std::fixed << std::setprecision(2)
                              << top.priorityScore << "\n";
                    std::cout << "Heap Array Layout (index -> foodId : score):\n";
                    const auto& nodes = system.priorityHeap().rawNodes();
                    for (int i = 0; i < nodes.size(); ++i) {
                        const auto* item = system.getFoodById(nodes[i].foodId);
                        std::cout << "  [" << i << "] Food #" << nodes[i].foodId
                                  << " (" << (item ? item->name : "?") << ") -> Score "
                                  << nodes[i].priorityScore << "\n";
                    }
                }
                break;
            }
            case 5: {
                auto results = system.runMatchingRound();
                if (results.empty()) {
                    std::cout << "No items available in Min Heap to match.\n";
                }
                for (int i = 0; i < results.size(); ++i) {
                    const auto& r = results[i];
                    if (r.matched) {
                        std::cout << "  [MATCHED] Food #" << r.foodId << " (" << r.foodName
                                  << ") -> Org #" << r.orgId << " (" << r.orgName
                                  << ") | " << r.reason << "\n";
                    } else {
                        std::cout << "  [DEFERRED] Food #" << r.foodId << " (" << r.foodName
                                  << ") | " << r.reason << "\n";
                    }
                }
                break;
            }
            case 6: {
                printFoodTable(system.foods());
                int foodId = readInt("Enter Assigned Food ID: ");
                int outcome = readInt("Outcome (1 = Delivered, 2 = Failed): ");
                std::string notes = readLine("Notes (optional): ");
                if (system.markDeliveryOutcome(foodId, outcome == 1, notes, &err)) {
                    std::cout << "Delivery outcome recorded.\n";
                } else {
                    std::cout << "Error: " << err << "\n";
                }
                break;
            }
            case 7: {
                double hrs = readDouble("Hours to advance clock: ");
                int expired = system.advanceTime(hrs);
                std::cout << "Clock is now " << system.simulationHour()
                          << "h. Newly expired items: " << expired << "\n";
                auto newAlerts = system.getExpiringSoonAlerts(3.0);
                if (!newAlerts.empty()) {
                    std::cout << "EXPIRY ALERTS (<= 3.0 hours left):\n";
                    printFoodTable(newAlerts);
                }
                break;
            }
            case 8: {
                std::cout << "--- Delivery History Linked List ("
                          << system.deliveryHistory().count() << ") ---\n";
                system.deliveryHistory().traverse([](const models::DeliveryHistoryEntry& h) {
                    std::cout << "  [Hist #" << h.historyId << "] Food #" << h.foodId
                              << " | Org #" << h.orgId << " | " << models::statusToString(h.status)
                              << " @ " << h.timestampHour << "h | " << h.notes << "\n";
                });
                break;
            }
            case 9: {
                std::cout << "  1. Linear Search (by category/name/donor)\n";
                std::cout << "  2. Sort (Merge Sort)\n";
                int sub = readInt("Choose: ");
                if (sub == 1) {
                    std::string field = readLine("Field (category/name/donor/area): ");
                    std::string q = readLine("Query: ");
                    auto res = system.searchByLinear(field, q);
                    std::cout << res.metrics.algorithmName << " | Comparisons: "
                              << res.metrics.comparisons << " | Time: "
                              << res.metrics.durationMicros << " us\n";
                    printFoodTable(res.records);
                } else if (sub == 2) {
                    std::cout << "Sort by: 0=ID, 1=Expiry, 2=Quantity, 3=Category, 4=Priority: ";
                    int f = readInt("");
                    auto field = static_cast<dsa::SortField>(f >= 0 && f <= 4 ? f : 4);
                    auto res = system.sortFoods(field);
                    std::cout << res.metrics.algorithmName << " -> " << res.metrics.comparisons
                              << " comparisons (" << res.metrics.durationMicros << " us)\n";
                    printFoodTable(res.records);
                }
                break;
            }
            case 10: {
                auto rep = system.generateWasteReport();
                std::cout << "\n--- Food Waste & Rescue Summary ---\n";
                std::cout << "  Total Records:       " << rep.totalFoodRecords << "\n";
                std::cout << "  Servings Donated:    " << rep.totalServingsDonated << "\n";
                std::cout << "  Servings Delivered:  " << rep.totalServingsDelivered << "\n";
                std::cout << "  Servings Active:     " << rep.totalServingsActive << "\n";
                std::cout << "  Servings Expired:    " << rep.totalServingsExpired << "\n";
                std::cout << "  Status Counts:       Pending=" << rep.pendingCount
                          << ", Assigned=" << rep.assignedCount
                          << ", Delivered=" << rep.deliveredCount
                          << ", Failed=" << rep.failedCount
                          << ", Expired=" << rep.expiredCount << "\n";
                std::cout << "  Rescue Rate (resolved): " << std::fixed << std::setprecision(1)
                          << rep.rescueRatePercent << "%\n";
                break;
            }
            case 11: {
                int sl = readInt("1 = Save to files, 2 = Load from files: ");
                if (sl == 1) {
                    if (system.saveToDirectory(dataDir, &err)) {
                        std::cout << "Saved to " << dataDir << "\n";
                    } else {
                        std::cout << "Save error: " << err << "\n";
                    }
                } else {
                    if (system.loadFromDirectory(dataDir, &err)) {
                        std::cout << "Loaded from " << dataDir << "\n";
                    } else {
                        std::cout << "Load error: " << err << "\n";
                    }
                }
                break;
            }
            case 12: {
                system.loadSampleData();
                std::cout << "Sample dataset loaded.\n";
                break;
            }
            default:
                std::cout << "Unknown option.\n";
        }
    }
    return 0;
}
