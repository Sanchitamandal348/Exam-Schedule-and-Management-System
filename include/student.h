#pragma once
#ifndef STUDENT_H
#define STUDENT_H

#include <string>
#include <vector>
#include "utils.h"

struct Student {
    std::string studentId;
    std::string rollNumber;
    std::string name;
    std::string department;
    std::string semester;
    std::string section;
    std::string email;
    std::string phone;
    std::string password;

    std::string serialize() const;
    static Student deserialize(const std::string& line);
    bool isEmpty() const { return studentId.empty(); }
};

class StudentManager {
public:
    StudentManager();
    void menu(const std::vector<std::string>& breadcrumb);
    void addStudent();
    void editStudent();
    void deleteStudent();
    void searchStudent();
    void viewAllStudents();
    void viewStudent(const std::string& id);

    std::vector<Student> loadAll() const;
    bool saveAll(const std::vector<Student>& students) const;
    Student findById(const std::string& id) const;
    Student findByRoll(const std::string& roll) const;
    std::vector<Student> findByDeptSem(const std::string& dept, const std::string& sem) const;
    int getTotalCount() const;

private:
    void printStudentTable(const std::vector<Student>& students) const;
    bool idExists(const std::string& id, const std::vector<Student>& students) const;
    bool rollExists(const std::string& roll, const std::vector<Student>& students, const std::string& excludeId = "") const;
    bool emailExists(const std::string& email, const std::vector<Student>& students, const std::string& excludeId = "") const;
    std::string nextId() const;
};

#endif // STUDENT_H