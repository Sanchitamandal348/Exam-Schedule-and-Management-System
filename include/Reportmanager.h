#pragma once
#ifndef REPORTMANAGER_H
#define REPORTMANAGER_H

#include <string>
#include <vector>
#include "utils.h"
#include "Scheduler.h"
#include "Student.h"
#include "Faculty.h"
#include "Subject.h"
#include "Hall.h"
#include "SeatArrangement.h"

class ReportManager {
public:
    ReportManager();
    void menu(const std::vector<std::string>& breadcrumb);
    void reportStudents();
    void reportFaculty();
    void reportSubjects();
    void reportHalls();
    void reportDailySchedule();
    void reportSemesterSchedule();
    void reportCompletedExams();
    void reportUpcomingExams();
    void reportHallOccupancy();

private:
    bool saveToFile(const std::string& filename, const std::string& content);
    Scheduler    sched_;
    StudentManager studentMgr_;
    FacultyManager facultyMgr_;
    SubjectManager subjectMgr_;
    HallManager    hallMgr_;
    SeatArrangement seatMgr_;
};

#endif // REPORTMANAGER_H