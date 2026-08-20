#pragma once
#ifndef EXAM_H
#define EXAM_H

#include <string>
#include <vector>
#include "utils.h"

enum class ExamStatus { SCHEDULED, COMPLETED, CANCELLED };

struct Exam {
    std::string examId;
    std::string subjectCode;
    std::string subjectName;
    std::string department;
    std::string semester;
    std::string date;
    std::string time;
    int         durationMins = 180;
    std::string hallNumber;
    std::string invigilatorId;
    std::string invigilatorName;
    ExamStatus  status = ExamStatus::SCHEDULED;

    std::string serialize() const;
    static Exam deserialize(const std::string& line);
    bool isEmpty() const { return examId.empty(); }
    std::string statusStr() const;
    bool isUpcoming() const;
    bool isCompleted() const { return status == ExamStatus::COMPLETED; }
};

#endif // EXAM_H