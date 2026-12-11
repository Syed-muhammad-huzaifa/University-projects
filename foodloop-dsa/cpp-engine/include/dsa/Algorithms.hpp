#ifndef FOODLOOP_ALGORITHMS_HPP
#define FOODLOOP_ALGORITHMS_HPP

#include "DynamicArray.hpp"
#include "../models/FoodLoopTypes.hpp"
#include <cctype>
#include <chrono>
#include <string>

namespace foodloop::dsa {

enum class SortField {
    FoodId = 0,
    Expiry = 1,
    Quantity = 2,
    Category = 3,
    Priority = 4,
    Price = 5,
    Discount = 6
};

struct AlgorithmMetrics {
    std::string algorithmName;
    int comparisons = 0;
    double durationMicros = 0.0;
};

inline std::string toLowerCopy(const std::string& s) {
    std::string out = s;
    for (size_t i = 0; i < out.size(); ++i) {
        out[i] = static_cast<char>(std::tolower(static_cast<unsigned char>(out[i])));
    }
    return out;
}

inline int compareFoodRecords(const models::FoodRecord& a,
                              const models::FoodRecord& b,
                              SortField field,
                              int& comparisons) {
    ++comparisons;
    switch (field) {
        case SortField::FoodId:
            if (a.foodId < b.foodId) return -1;
            if (a.foodId > b.foodId) return 1;
            return 0;
        case SortField::Expiry:
            if (a.expiryHoursLeft < b.expiryHoursLeft) return -1;
            if (a.expiryHoursLeft > b.expiryHoursLeft) return 1;
            return (a.foodId < b.foodId) ? -1 : (a.foodId > b.foodId ? 1 : 0);
        case SortField::Quantity:
            // Higher quantity first for descending usefulness or ascending?
            // Standard ascending sort on quantity; tie-break by foodId
            if (a.quantity < b.quantity) return -1;
            if (a.quantity > b.quantity) return 1;
            return (a.foodId < b.foodId) ? -1 : (a.foodId > b.foodId ? 1 : 0);
        case SortField::Category: {
            std::string ca = toLowerCopy(a.category);
            std::string cb = toLowerCopy(b.category);
            if (ca < cb) return -1;
            if (ca > cb) return 1;
            return (a.foodId < b.foodId) ? -1 : (a.foodId > b.foodId ? 1 : 0);
        }
        case SortField::Priority:
            if (a.priorityScore < b.priorityScore) return -1;
            if (a.priorityScore > b.priorityScore) return 1;
            return (a.foodId < b.foodId) ? -1 : (a.foodId > b.foodId ? 1 : 0);
        case SortField::Price:
            if (a.discountedPrice < b.discountedPrice) return -1;
            if (a.discountedPrice > b.discountedPrice) return 1;
            return (a.foodId < b.foodId) ? -1 : (a.foodId > b.foodId ? 1 : 0);
        case SortField::Discount: {
            double da = a.discountPercent();
            double db = b.discountPercent();
            // Highest discount percentage first
            if (da > db) return -1;
            if (da < db) return 1;
            return (a.foodId < b.foodId) ? -1 : (a.foodId > b.foodId ? 1 : 0);
        }
    }
    return 0;
}

namespace detail {

inline void mergeRanges(DynamicArray<models::FoodRecord>& arr,
                        int left,
                        int mid,
                        int right,
                        SortField field,
                        int& comparisons) {
    int n1 = mid - left + 1;
    int n2 = right - mid;

    DynamicArray<models::FoodRecord> leftArr(n1 > 0 ? n1 : 1);
    DynamicArray<models::FoodRecord> rightArr(n2 > 0 ? n2 : 1);

    for (int i = 0; i < n1; ++i) {
        leftArr.pushBack(arr[left + i]);
    }
    for (int j = 0; j < n2; ++j) {
        rightArr.pushBack(arr[mid + 1 + j]);
    }

    int i = 0;
    int j = 0;
    int k = left;

    while (i < n1 && j < n2) {
        if (compareFoodRecords(leftArr[i], rightArr[j], field, comparisons) <= 0) {
            arr[k++] = leftArr[i++];
        } else {
            arr[k++] = rightArr[j++];
        }
    }

    while (i < n1) {
        arr[k++] = leftArr[i++];
    }
    while (j < n2) {
        arr[k++] = rightArr[j++];
    }
}

inline void mergeSortRecursive(DynamicArray<models::FoodRecord>& arr,
                               int left,
                               int right,
                               SortField field,
                               int& comparisons) {
    if (left >= right) {
        return;
    }
    int mid = left + (right - left) / 2;
    mergeSortRecursive(arr, left, mid, field, comparisons);
    mergeSortRecursive(arr, mid + 1, right, field, comparisons);
    mergeRanges(arr, left, mid, right, field, comparisons);
}

}  // namespace detail

/**
 * @brief Merge Sort — O(n log n) time complexity.
 */
inline AlgorithmMetrics mergeSortFoods(DynamicArray<models::FoodRecord>& arr, SortField field) {
    AlgorithmMetrics metrics;
    metrics.algorithmName = "Merge Sort O(n log n)";
    auto start = std::chrono::high_resolution_clock::now();
    if (arr.size() > 1) {
        detail::mergeSortRecursive(arr, 0, arr.size() - 1, field, metrics.comparisons);
    }
    auto end = std::chrono::high_resolution_clock::now();
    metrics.durationMicros =
        std::chrono::duration<double, std::micro>(end - start).count();
    return metrics;
}

/**
 * @brief Linear Search O(n) across category, name, or donor (case-insensitive substring match).
 */
inline DynamicArray<models::FoodRecord> linearSearchFoods(
    const DynamicArray<models::FoodRecord>& arr,
    const std::string& fieldName,
    const std::string& query,
    AlgorithmMetrics* outMetrics = nullptr) {
    AlgorithmMetrics metrics;
    metrics.algorithmName = "Linear Search O(n)";
    auto start = std::chrono::high_resolution_clock::now();

    DynamicArray<models::FoodRecord> matches;
    std::string qLower = toLowerCopy(query);
    std::string fLower = toLowerCopy(fieldName);

    for (int i = 0; i < arr.size(); ++i) {
        ++metrics.comparisons;
        std::string target;
        if (fLower == "category") {
            target = toLowerCopy(arr[i].category);
        } else if (fLower == "donor") {
            target = toLowerCopy(arr[i].donor);
        } else if (fLower == "area") {
            target = toLowerCopy(arr[i].area);
        } else {
            target = toLowerCopy(arr[i].name);
        }

        if (qLower.empty() || target.find(qLower) != std::string::npos) {
            matches.pushBack(arr[i]);
        }
    }

    auto end = std::chrono::high_resolution_clock::now();
    metrics.durationMicros =
        std::chrono::duration<double, std::micro>(end - start).count();
    if (outMetrics != nullptr) {
        *outMetrics = metrics;
    }
    return matches;
}

/**
 * @brief Binary Search O(log n) by Food ID on a copy sorted by FoodId.
 * Returns index in the sorted array, or -1 if not found.
 */
inline int binarySearchById(const DynamicArray<models::FoodRecord>& sortedById,
                            int targetFoodId,
                            AlgorithmMetrics* outMetrics = nullptr) {
    AlgorithmMetrics metrics;
    metrics.algorithmName = "Binary Search O(log n)";
    auto start = std::chrono::high_resolution_clock::now();

    int low = 0;
    int high = sortedById.size() - 1;
    int foundIdx = -1;

    while (low <= high) {
        int mid = low + (high - low) / 2;
        ++metrics.comparisons;
        if (sortedById[mid].foodId == targetFoodId) {
            foundIdx = mid;
            break;
        } else if (sortedById[mid].foodId < targetFoodId) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }

    auto end = std::chrono::high_resolution_clock::now();
    metrics.durationMicros =
        std::chrono::duration<double, std::micro>(end - start).count();
    if (outMetrics != nullptr) {
        *outMetrics = metrics;
    }
    return foundIdx;
}

}  // namespace foodloop::dsa

#endif
