#ifndef FOODLOOP_LINKED_LIST_HPP
#define FOODLOOP_LINKED_LIST_HPP

#include "DynamicArray.hpp"

namespace foodloop::dsa {

/**
 * @brief Manually implemented Singly Linked List (replaces std::list).
 * Used for currently available donations and delivery history log.
 */
template <typename T>
class SinglyLinkedList {
public:
    struct Node {
        T data;
        Node* next;
        explicit Node(const T& val) : data(val), next(nullptr) {}
    };

private:
    Node* head_;
    Node* tail_;
    int count_;

    void copyFrom(const SinglyLinkedList& other) {
        Node* curr = other.head_;
        while (curr != nullptr) {
            insertAtEnd(curr->data);
            curr = curr->next;
        }
    }

public:
    SinglyLinkedList() : head_(nullptr), tail_(nullptr), count_(0) {}

    SinglyLinkedList(const SinglyLinkedList& other) : head_(nullptr), tail_(nullptr), count_(0) {
        copyFrom(other);
    }

    SinglyLinkedList& operator=(const SinglyLinkedList& other) {
        if (this == &other) {
            return *this;
        }
        clear();
        copyFrom(other);
        return *this;
    }

    ~SinglyLinkedList() {
        clear();
    }

    // O(1) insertion at tail
    void insertAtEnd(const T& value) {
        Node* newNode = new Node(value);
        if (head_ == nullptr) {
            head_ = tail_ = newNode;
        } else {
            tail_->next = newNode;
            tail_ = newNode;
        }
        ++count_;
    }

    // O(n) delete first node matching predicate
    template <typename Predicate>
    bool deleteWhere(Predicate pred) {
        Node* curr = head_;
        Node* prev = nullptr;
        while (curr != nullptr) {
            if (pred(curr->data)) {
                if (prev == nullptr) {
                    head_ = curr->next;
                } else {
                    prev->next = curr->next;
                }
                if (curr == tail_) {
                    tail_ = prev;
                }
                delete curr;
                --count_;
                return true;
            }
            prev = curr;
            curr = curr->next;
        }
        return false;
    }

    template <typename Predicate>
    bool containsWhere(Predicate pred) const {
        Node* curr = head_;
        while (curr != nullptr) {
            if (pred(curr->data)) {
                return true;
            }
            curr = curr->next;
        }
        return false;
    }

    template <typename Visitor>
    void traverse(Visitor visit) const {
        Node* curr = head_;
        while (curr != nullptr) {
            visit(curr->data);
            curr = curr->next;
        }
    }

    DynamicArray<T> toArray() const {
        DynamicArray<T> result(count_ > 0 ? count_ : 4);
        Node* curr = head_;
        while (curr != nullptr) {
            result.pushBack(curr->data);
            curr = curr->next;
        }
        return result;
    }

    void clear() {
        Node* curr = head_;
        while (curr != nullptr) {
            Node* nextNode = curr->next;
            delete curr;
            curr = nextNode;
        }
        head_ = nullptr;
        tail_ = nullptr;
        count_ = 0;
    }

    int count() const { return count_; }
    bool empty() const { return count_ == 0; }
    const Node* head() const { return head_; }
};

}  // namespace foodloop::dsa

#endif
