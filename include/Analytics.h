#pragma once
#ifndef ANALYTICS_H
#define ANALYTICS_H

#include <string>
#include <vector>
#include "utils.h"
#include "Scheduler.h"
#include "Student.h"
#include "Faculty.h"
#include "Hall.h"

class Analytics {
public:
    Analytics();
    void menu(const std::vector<std::string>& breadcrumb);
    void showDashboard();
    void showScheduleQualityScore();
    void showExamPressureMeter();
    void showHallUtilization();
    void showFacultyWorkload();

private:
    int  computeQualityScore() const;
    void printAsciiBar(const std::string& label, double value, double maxValue,
                       int barWidth = 30, int color = CLR_CYAN) const;

    Scheduler      sched_;
    StudentManager studentMgr_;
    FacultyManager facultyMgr_;
    HallManager    hallMgr_;
};

#endif // ANALYTICS_H