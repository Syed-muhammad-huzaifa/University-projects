#ifndef FOODLOOP_MIN_HEAP_HPP
#define FOODLOOP_MIN_HEAP_HPP

#include "DynamicArray.hpp"
#include <stdexcept>

namespace foodloop::dsa {

/**
 * @brief Node stored inside the MinHeap.
 * Lower priorityScore means higher urgency (placed closer to root).
 */
struct HeapNode {
    int foodId;
    double priorityScore;

    HeapNode() : foodId(-1), priorityScore(0.0) {}
    HeapNode(int id, double score) : foodId(id), priorityScore(score) {}
};

/**
 * @brief Manually implemented array-backed Min Heap (replaces std::priority_queue).
 *
 * Parent of index i: (i - 1) / 2
 * Left child of i:   2 * i + 1
 * Right child of i:  2 * i + 2
 *
 * A position index (`pos_[foodId] -> heap index`) is maintained next to the heap
 * array. It makes `contains`, `updatePriority` and `removeByFoodId` O(1) to locate
 * and O(log n) to repair, instead of the O(n) linear scan a plain array heap needs.
 * foodIds are small, sequential, non-negative integers, so a direct-address table
 * is both the simplest and the fastest lookup structure.
 *
 * Complexities:
 *   insert O(log n) | peekMin O(1) | extractMin O(log n) | buildHeap O(n)
 *   updatePriority O(log n) | removeByFoodId O(log n) | contains O(1)
 */
class MinHeap {
private:
    DynamicArray<HeapNode> heap_;
    DynamicArray<int> pos_;  // pos_[foodId] = index inside heap_, or -1 when absent

    static bool isHigherPriority(const HeapNode& a, const HeapNode& b) {
        if (a.priorityScore != b.priorityScore) {
            return a.priorityScore < b.priorityScore;
        }
        // Tie-breaker: smaller foodId (earlier added) goes first
        return a.foodId < b.foodId;
    }

    int positionOf(int foodId) const {
        if (foodId < 0 || foodId >= pos_.size()) {
            return -1;
        }
        return pos_[foodId];
    }

    void setPosition(int foodId, int index) {
        if (foodId < 0) {
            throw std::invalid_argument("MinHeap: foodId must be non-negative");
        }
        while (pos_.size() <= foodId) {
            pos_.pushBack(-1);
        }
        pos_[foodId] = index;
    }

    void swapNodes(int i, int j) {
        HeapNode temp = heap_[i];
        heap_[i] = heap_[j];
        heap_[j] = temp;
        setPosition(heap_[i].foodId, i);
        setPosition(heap_[j].foodId, j);
    }

    void heapifyUp(int index) {
        while (index > 0) {
            int parent = (index - 1) / 2;
            if (isHigherPriority(heap_[index], heap_[parent])) {
                swapNodes(index, parent);
                index = parent;
            } else {
                break;
            }
        }
    }

    void heapifyDown(int index) {
        int n = heap_.size();
        while (true) {
            int smallest = index;
            int left = 2 * index + 1;
            int right = 2 * index + 2;

            if (left < n && isHigherPriority(heap_[left], heap_[smallest])) {
                smallest = left;
            }
            if (right < n && isHigherPriority(heap_[right], heap_[smallest])) {
                smallest = right;
            }

            if (smallest != index) {
                swapNodes(index, smallest);
                index = smallest;
            } else {
                break;
            }
        }
    }

public:
    MinHeap() = default;

    // O(log n). Re-inserting an existing foodId updates its priority instead.
    void insert(int foodId, double priorityScore) {
        if (positionOf(foodId) >= 0) {
            updatePriority(foodId, priorityScore);
            return;
        }
        heap_.pushBack(HeapNode(foodId, priorityScore));
        int last = heap_.size() - 1;
        setPosition(foodId, last);
        heapifyUp(last);
    }

    // O(1)
    HeapNode peekMin() const {
        if (heap_.empty()) {
            throw std::runtime_error("MinHeap::peekMin called on empty heap");
        }
        return heap_[0];
    }

    // O(log n)
    HeapNode extractMin() {
        if (heap_.empty()) {
            throw std::runtime_error("MinHeap::extractMin called on empty heap");
        }
        HeapNode minNode = heap_[0];
        int lastIdx = heap_.size() - 1;
        setPosition(minNode.foodId, -1);
        if (lastIdx == 0) {
            heap_.popBack();
            return minNode;
        }
        heap_[0] = heap_[lastIdx];
        heap_.popBack();
        setPosition(heap_[0].foodId, 0);
        heapifyDown(0);
        return minNode;
    }

    // O(n) bottom-up (Floyd) heap construction from an array of HeapNodes.
    // Duplicate foodIds are collapsed, keeping the more urgent entry.
    void buildHeap(const DynamicArray<HeapNode>& nodes) {
        heap_.clear();
        pos_.clear();
        for (int i = 0; i < nodes.size(); ++i) {
            int existing = positionOf(nodes[i].foodId);
            if (existing >= 0) {
                if (isHigherPriority(nodes[i], heap_[existing])) {
                    heap_[existing] = nodes[i];
                }
                continue;
            }
            heap_.pushBack(nodes[i]);
            setPosition(nodes[i].foodId, heap_.size() - 1);
        }
        for (int i = (heap_.size() / 2) - 1; i >= 0; --i) {
            heapifyDown(i);
        }
    }

    // O(log n): updates priority of an existing foodId and restores the heap property.
    bool updatePriority(int foodId, double newScore) {
        int i = positionOf(foodId);
        if (i < 0) {
            return false;
        }
        double oldScore = heap_[i].priorityScore;
        heap_[i].priorityScore = newScore;
        if (newScore < oldScore) {
            heapifyUp(i);
        } else {
            heapifyDown(i);
        }
        return true;
    }

    // O(log n)
    bool removeByFoodId(int foodId) {
        int i = positionOf(foodId);
        if (i < 0) {
            return false;
        }
        int lastIdx = heap_.size() - 1;
        setPosition(foodId, -1);
        if (i == lastIdx) {
            heap_.popBack();
            return true;
        }
        HeapNode moved = heap_[lastIdx];
        heap_[i] = moved;
        heap_.popBack();
        setPosition(moved.foodId, i);
        heapifyUp(i);
        heapifyDown(positionOf(moved.foodId));
        return true;
    }

    // O(1)
    bool contains(int foodId) const {
        return positionOf(foodId) >= 0;
    }

    // Verifies the min-heap ordering invariant (used by tests and the UI visualizer).
    bool isValidHeap() const {
        int n = heap_.size();
        for (int i = 0; i < n; ++i) {
            int left = 2 * i + 1;
            int right = 2 * i + 2;
            if (left < n && isHigherPriority(heap_[left], heap_[i])) {
                return false;
            }
            if (right < n && isHigherPriority(heap_[right], heap_[i])) {
                return false;
            }
        }
        return true;
    }

    // Verifies that the position index mirrors the heap array exactly.
    bool isIndexConsistent() const {
        int present = 0;
        for (int i = 0; i < heap_.size(); ++i) {
            if (positionOf(heap_[i].foodId) != i) {
                return false;
            }
            ++present;
        }
        int indexed = 0;
        for (int id = 0; id < pos_.size(); ++id) {
            if (pos_[id] >= 0) {
                ++indexed;
            }
        }
        return indexed == present;
    }

    void clear() {
        heap_.clear();
        pos_.clear();
    }
    int size() const { return heap_.size(); }
    bool empty() const { return heap_.empty(); }

    const DynamicArray<HeapNode>& rawNodes() const { return heap_; }
};

}  // namespace foodloop::dsa

#endif
