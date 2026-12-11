#ifndef FOODLOOP_QUEUE_HPP
#define FOODLOOP_QUEUE_HPP

#include "DynamicArray.hpp"
#include <stdexcept>

namespace foodloop::dsa {

/**
 * @brief Manually implemented FIFO Queue using a circular dynamic array
 * (replaces std::queue). Supports O(1) amortized enqueue and O(1) dequeue.
 */
template <typename T>
class Queue {
private:
    T* data_;
    int frontIdx_;
    int rearIdx_;
    int count_;
    int capacity_;

    void resize(int newCapacity) {
        T* newData = new T[newCapacity];
        for (int i = 0; i < count_; ++i) {
            newData[i] = data_[(frontIdx_ + i) % capacity_];
        }
        delete[] data_;
        data_ = newData;
        frontIdx_ = 0;
        rearIdx_ = count_;
        capacity_ = newCapacity;
    }

public:
    explicit Queue(int initialCapacity = 8)
        : data_(nullptr),
          frontIdx_(0),
          rearIdx_(0),
          count_(0),
          capacity_(initialCapacity > 0 ? initialCapacity : 8) {
        data_ = new T[capacity_];
    }

    Queue(const Queue& other)
        : data_(new T[other.capacity_]),
          frontIdx_(0),
          rearIdx_(other.count_),
          count_(other.count_),
          capacity_(other.capacity_) {
        for (int i = 0; i < count_; ++i) {
            data_[i] = other.data_[(other.frontIdx_ + i) % other.capacity_];
        }
    }

    Queue& operator=(const Queue& other) {
        if (this == &other) {
            return *this;
        }
        T* newData = new T[other.capacity_];
        for (int i = 0; i < other.count_; ++i) {
            newData[i] = other.data_[(other.frontIdx_ + i) % other.capacity_];
        }
        delete[] data_;
        data_ = newData;
        frontIdx_ = 0;
        rearIdx_ = other.count_;
        count_ = other.count_;
        capacity_ = other.capacity_;
        return *this;
    }

    ~Queue() {
        delete[] data_;
    }

    void enqueue(const T& item) {
        if (count_ == capacity_) {
            resize(capacity_ * 2);
        }
        data_[rearIdx_] = item;
        rearIdx_ = (rearIdx_ + 1) % capacity_;
        ++count_;
    }

    T dequeue() {
        if (count_ == 0) {
            throw std::runtime_error("Queue::dequeue called on empty queue");
        }
        T item = data_[frontIdx_];
        frontIdx_ = (frontIdx_ + 1) % capacity_;
        --count_;
        return item;
    }

    const T& front() const {
        if (count_ == 0) {
            throw std::runtime_error("Queue::front called on empty queue");
        }
        return data_[frontIdx_];
    }

    bool isEmpty() const { return count_ == 0; }
    int size() const { return count_; }

    void clear() {
        frontIdx_ = 0;
        rearIdx_ = 0;
        count_ = 0;
    }

    DynamicArray<T> toArray() const {
        DynamicArray<T> result(count_ > 0 ? count_ : 4);
        for (int i = 0; i < count_; ++i) {
            result.pushBack(data_[(frontIdx_ + i) % capacity_]);
        }
        return result;
    }
};

}  // namespace foodloop::dsa

#endif
