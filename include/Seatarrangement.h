#pragma once
#ifndef SEATARRANGEMENT_H
#define SEATARRANGEMENT_H

#include <string>
#include <vector>
#include "utils.h"

struct SeatRecord {
    std::string examId;
    std::string seatNumber;
    std::string studentId;
    std::string studentName;
    std::string rollNumber;

    std::string serialize() const;
    static SeatRecord deserialize(const std::string& line);
};

class SeatArrangement {
public:
    SeatArrangement();
    void menu(const std::vector<std::string>& breadcrumb);
    bool generateSeats(const std::string& examId);
    void viewSeatingPlan(const std::string& examId);
    std::string getSeatForStudent(const std::string& examId, const std::string& studentId) const;
    std::vector<SeatRecord> loadAll() const;
    bool saveAll(const std::vector<SeatRecord>& list) const;
    std::vector<SeatRecord> getSeatsForExam(const std::string& examId) const;

private:
    void printSeatingTable(const std::vector<SeatRecord>& seats) const;
};

#endif // SEATARRANGEMENT_H