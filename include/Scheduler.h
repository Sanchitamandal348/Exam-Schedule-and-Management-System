#pragma once
#ifndef SCHEDULER_H
#define SCHEDULER_H

#include "Exam.h"
#include "Student.h"
#include "Faculty.h"
#include "Subject.h"
#include "Hall.h"
#include <vector>
#include <string>

struct ConflictResult {
    bool hasConflict = false;
    std::vector<std::string> messages;
    std::vector<std::string> suggestions;
};

class Scheduler {
public:
    Scheduler();
    void menu(const std::vector<std::string>& breadcrumb);
    void createExam();
    void editExam();
    void cancelExam();
    void markCompleted();
    void viewAllExams();
    void viewExamsByDate();
    void viewExamsBySemester();
    void viewExamDetails(const std::string& examId);
    ConflictResult checkConflicts(const Exam& proposed, const std::string& excludeExamId = "") const;

    std::vector<Exam> loadAll() const;
    bool saveAll(const std::vector<Exam>& list) const;
    Exam findById(const std::string& id) const;
    std::vector<Exam> getExamsForStudent(const std::string& dept, const std::string& sem) const;
    std::vector<Exam> getUpcomingExams() const;
    std::vector<Exam> getCompletedExams() const;
    int getTotalCount() const;
    int getScheduledCount() const;
    int getCompletedCount() const;
    int getPendingCount() const;

private:
    void printExamTable(const std::vector<Exam>& list) const;
    std::string nextExamId() const;
    void autoAssignInvigilator(Exam& exam) const;
    void printConflicts(const ConflictResult& cr) const;

    StudentManager  studentMgr_;
    FacultyManager  facultyMgr_;
    SubjectManager  subjectMgr_;
    HallManager     hallMgr_;
};

#endif // SCHEDULER_H