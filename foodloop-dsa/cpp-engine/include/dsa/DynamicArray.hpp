#ifndef FOODLOOP_DYNAMIC_ARRAY_HPP
#define FOODLOOP_DYNAMIC_ARRAY_HPP

#include <stdexcept>

namespace foodloop::dsa {

/**
 * @brief Manually implemented dynamic array (replaces std::vector).
 * Supports O(1) amortized append, O(1) random access by index,
 * and automatic capacity doubling when full.
 */
template <typename T>
class DynamicArray {
private:
    T* data_;
    int size_;
    int capacity_;

    void resize(int newCapacity) {
        if (newCapacity < 1) {
            newCapacity = 1;
        }
        T* newData = new T[newCapacity];
        for (int i = 0; i < size_; ++i) {
            newData[i] = data_[i];
        }
        delete[] data_;
        data_ = newData;
        capacity_ = newCapacity;
    }

public:
    explicit DynamicArray(int initialCapacity = 8)
        : data_(nullptr), size_(0), capacity_(initialCapacity > 0 ? initialCapacity : 8) {
        data_ = new T[capacity_];
    }

    DynamicArray(const DynamicArray& other)
        : data_(new T[other.capacity_]), size_(other.size_), capacity_(other.capacity_) {
        for (int i = 0; i < size_; ++i) {
            data_[i] = other.data_[i];
        }
    }

    DynamicArray& operator=(const DynamicArray& other) {
        if (this == &other) {
            return *this;
        }
        T* newData = new T[other.capacity_];
        for (int i = 0; i < other.size_; ++i) {
            newData[i] = other.data_[i];
        }
        delete[] data_;
        data_ = newData;
        size_ = other.size_;
        capacity_ = other.capacity_;
        return *this;
    }

    DynamicArray(DynamicArray&& other) noexcept
        : data_(other.data_), size_(other.size_), capacity_(other.capacity_) {
        other.data_ = nullptr;
        other.size_ = 0;
        other.capacity_ = 0;
    }

    DynamicArray& operator=(DynamicArray&& other) noexcept {
        if (this == &other) {
            return *this;
        }
        delete[] data_;
        data_ = other.data_;
        size_ = other.size_;
        capacity_ = other.capacity_;
        other.data_ = nullptr;
        other.size_ = 0;
        other.capacity_ = 0;
        return *this;
    }

    ~DynamicArray() {
        delete[] data_;
    }

    void pushBack(const T& value) {
        if (size_ == capacity_) {
            resize(capacity_ * 2);
        }
        data_[size_++] = value;
    }

    void popBack() {
        if (size_ == 0) {
            throw std::out_of_range("DynamicArray::popBack on empty array");
        }
        --size_;
    }

    void removeAt(int index) {
        if (index < 0 || index >= size_) {
            throw std::out_of_range("DynamicArray::removeAt index out of bounds");
        }
        for (int i = index; i < size_ - 1; ++i) {
            data_[i] = data_[i + 1];
        }
        --size_;
    }

    void clear() {
        size_ = 0;
    }

    T& operator[](int index) {
        if (index < 0 || index >= size_) {
            throw std::out_of_range("DynamicArray::operator[] index out of bounds");
        }
        return data_[index];
    }

    const T& operator[](int index) const {
        if (index < 0 || index >= size_) {
            throw std::out_of_range("DynamicArray::operator[] index out of bounds");
        }
        return data_[index];
    }

    int size() const { return size_; }
    int capacity() const { return capacity_; }
    bool empty() const { return size_ == 0; }
};

}  // namespace foodloop::dsa

#endif
