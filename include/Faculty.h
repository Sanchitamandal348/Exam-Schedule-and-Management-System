#pragma once
#ifndef FACULTY_H
#define FACULTY_H

#include <string>
#include <vector>
#include "utils.h"

struct Faculty {
    std::string facultyId;
    std::string name;
    std::string department;
    std::string designation;
    std::string email;
    std::string phone;
    std::vector<std::string> availableDays;
    std::vector<std::string> assignedExamIds;

    std::string serialize() const;
    static Faculty deserialize(const std::string& line);
    bool isEmpty() const { return facultyId.empty(); }
    bool isAvailableOn(const std::string& day) const;
    int getWorkload() const { return (int)assignedExamIds.size(); }
};

class FacultyManager {
public:
    FacultyManager();
    void menu(const std::vector<std::string>& breadcrumb);
    void addFaculty();
    void editFaculty();
    void deleteFaculty();
    void searchFaculty();
    void viewAllFaculty();
    void viewFaculty(const std::string& id);

    std::vector<Faculty> loadAll() const;
    bool saveAll(const std::vector<Faculty>& list) const;
    Faculty findById(const std::string& id) const;
    Faculty findByName(const std::string& name) const;
    bool assignExam(const std::string& facultyId, const std::string& examId);
    bool removeExam(const std::string& facultyId, const std::string& examId);
    std::vector<Faculty> getAvailableFaculty(const std::string& examId) const;
    int getTotalCount() const;

private:
    void printFacultyTable(const std::vector<Faculty>& list) const;
    std::string nextId() const;
};

#endif // FACULTY_H