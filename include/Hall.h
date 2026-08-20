#pragma once
#ifndef HALL_H
#define HALL_H

#include <string>
#include <vector>
#include "utils.h"

struct Hall {
    std::string hallNumber;
    int         capacity      = 0;
    int         floor         = 0;
    bool        isAvailable   = true;
    std::string facilities;
    std::vector<std::string> bookedSlots;

    std::string serialize() const;
    static Hall deserialize(const std::string& line);
    bool isEmpty() const { return hallNumber.empty(); }
    bool isBookedAt(const std::string& date, const std::string& time) const;
};

class HallManager {
public:
    HallManager();
    void menu(const std::vector<std::string>& breadcrumb);
    void addHall();
    void editHall();
    void deleteHall();
    void viewAllHalls();

    std::vector<Hall> loadAll() const;
    bool saveAll(const std::vector<Hall>& list) const;
    Hall findByNumber(const std::string& num) const;
    std::vector<Hall> getAvailableHalls(int requiredCapacity, const std::string& date, const std::string& time) const;
    bool bookSlot(const std::string& hallNum, const std::string& date, const std::string& time);
    bool releaseSlot(const std::string& hallNum, const std::string& date, const std::string& time);
    int getTotalCount() const;

private:
    void printHallTable(const std::vector<Hall>& list) const;
};

#endif // HALL_H