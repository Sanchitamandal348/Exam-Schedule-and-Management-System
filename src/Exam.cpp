#include "Exam.h"

std::string Exam::serialize() const {
    std::string statusVal = "0";
    if (status == ExamStatus::COMPLETED)  statusVal = "1";
    if (status == ExamStatus::CANCELLED)  statusVal = "2";
    return examId + "|" + subjectCode + "|" + subjectName + "|" + department + "|" + semester + "|" +
           date + "|" + time + "|" + std::to_string(durationMins) + "|" + hallNumber + "|" +
           invigilatorId + "|" + invigilatorName + "|" + statusVal;
}

Exam Exam::deserialize(const std::string& line) {
    auto parts = Utils::split(line, '|');
    Exam e;
    if (parts.size() >= 12) {
        e.examId           = parts[0]; e.subjectCode    = parts[1];
        e.subjectName      = parts[2]; e.department     = parts[3];
        e.semester         = parts[4]; e.date           = parts[5];
        e.time             = parts[6];
        try { e.durationMins = std::stoi(parts[7]); } catch(...) { e.durationMins = 180; }
        e.hallNumber       = parts[8]; e.invigilatorId   = parts[9];
        e.invigilatorName  = parts[10];
        int s = 0;
        try { s = std::stoi(parts[11]); } catch(...) {}
        if (s == 1) e.status = ExamStatus::COMPLETED;
        else if (s == 2) e.status = ExamStatus::CANCELLED;
        else e.status = ExamStatus::SCHEDULED;
    }
    return e;
}

std::string Exam::statusStr() const {
    switch (status) {
        case ExamStatus::COMPLETED:  return "Completed";
        case ExamStatus::CANCELLED:  return "Cancelled";
        default:                     return "Scheduled";
    }
}

bool Exam::isUpcoming() const {
    return status == ExamStatus::SCHEDULED &&
           Utils::compareDates(date, Utils::getCurrentDate()) >= 0;
}