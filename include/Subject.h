#pragma once
#ifndef SUBJECT_H
#define SUBJECT_H

#include <string>
#include <vector>
#include "utils.h"

struct Subject {
    std::string subjectCode;
    std::string subjectName;
    std::string department;
    std::string semester;
    int credits       = 3;
    int examDurationMins = 180;
    std::string assignedFacultyId;

    std::string serialize() const;
    static Subject deserialize(const std::string& line);
    bool isEmpty() const { return subjectCode.empty(); }
};

class SubjectManager {
public:
    SubjectManager();
    void menu(const std::vector<std::string>& breadcrumb);
    void addSubject();
    void editSubject();
    void deleteSubject();
    void searchSubject();
    void viewAllSubjects();

    std::vector<Subject> loadAll() const;
    bool saveAll(const std::vector<Subject>& list) const;
    Subject findByCode(const std::string& code) const;
    std::vector<Subject> findByDeptSem(const std::string& dept, const std::string& sem) const;
    int getTotalCount() const;

private:
    void printSubjectTable(const std::vector<Subject>& list) const;
};

#endif // SUBJECT_H