import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Members
export const getMembers = (params) => axios.get(`${API}/members`, { params });
export const getMember = (id) => axios.get(`${API}/members/${id}`);
export const createMember = (data) => axios.post(`${API}/members`, data);
export const updateMember = (id, data) => axios.put(`${API}/members/${id}`, data);
export const deleteMember = (id) => axios.delete(`${API}/members/${id}`);

// Families
export const getFamilies = () => axios.get(`${API}/families`);
export const createFamily = (data) => axios.post(`${API}/families`, data);
export const addMemberToFamily = (familyId, memberId) => 
  axios.post(`${API}/families/${familyId}/members/${memberId}`);

// Departments
export const getDepartments = () => axios.get(`${API}/departments`);
export const getDepartment = (id) => axios.get(`${API}/departments/${id}`);
export const createDepartment = (data) => axios.post(`${API}/departments`, data);
export const updateDepartment = (id, data) => axios.put(`${API}/departments/${id}`, data);
export const deleteDepartment = (id) => axios.delete(`${API}/departments/${id}`);
export const getDepartmentMembers = (id) => axios.get(`${API}/departments/${id}/members`);
export const addDepartmentMember = (deptId, data) => 
  axios.post(`${API}/departments/${deptId}/members`, data);
export const removeDepartmentMember = (deptId, memberId) => 
  axios.delete(`${API}/departments/${deptId}/members/${memberId}`);
export const recordDepartmentAttendance = (data) => 
  axios.post(`${API}/department-attendance`, data);
export const getDepartmentAttendance = (deptId) => 
  axios.get(`${API}/department-attendance/${deptId}`);

// Groups
export const getGroups = (params) => axios.get(`${API}/groups`, { params });
export const getGroup = (id) => axios.get(`${API}/groups/${id}`);
export const createGroup = (data) => axios.post(`${API}/groups`, data);
export const updateGroup = (id, data) => axios.put(`${API}/groups/${id}`, data);
export const deleteGroup = (id) => axios.delete(`${API}/groups/${id}`);
export const getGroupMembers = (id) => axios.get(`${API}/groups/${id}/members`);
export const addGroupMember = (groupId, data) => 
  axios.post(`${API}/groups/${groupId}/members`, data);
export const removeGroupMember = (groupId, memberId) => 
  axios.delete(`${API}/groups/${groupId}/members/${memberId}`);
export const recordGroupAttendance = (data) => 
  axios.post(`${API}/group-attendance`, data);
export const getGroupAttendance = (groupId) => 
  axios.get(`${API}/group-attendance/${groupId}`);

// Service Attendance
export const getServiceAttendance = (params) => 
  axios.get(`${API}/service-attendance`, { params });
export const createServiceAttendance = (data) => 
  axios.post(`${API}/service-attendance`, data);

// Contributions
export const getContributions = (params) => axios.get(`${API}/contributions`, { params });
export const getMemberContributions = (memberId) => 
  axios.get(`${API}/contributions/member/${memberId}`);
export const createContribution = (data) => axios.post(`${API}/contributions`, data);
export const createContributionsBatch = (data) => 
  axios.post(`${API}/contributions/batch`, data);

// Expenses
export const getExpenses = (params) => axios.get(`${API}/expenses`, { params });
export const createExpense = (data) => axios.post(`${API}/expenses`, data);

// Notifications
export const getNotifications = () => axios.get(`${API}/notifications`);
export const markNotificationRead = (id) => axios.put(`${API}/notifications/${id}/read`);
export const markAllNotificationsRead = () => axios.put(`${API}/notifications/read-all`);
export const deleteNotification = (id) => axios.delete(`${API}/notifications/${id}`);

// Dashboard
export const getDashboardStats = () => axios.get(`${API}/dashboard/stats`);
export const getUpcomingBirthdays = () => axios.get(`${API}/dashboard/birthdays`);
export const getAttendanceTrend = () => axios.get(`${API}/dashboard/attendance-trend`);
export const getGivingTrend = () => axios.get(`${API}/dashboard/giving-trend`);
export const getRecentActivity = () => axios.get(`${API}/dashboard/recent-activity`);

// Reports
export const getFinancialSummary = (startDate, endDate) => 
  axios.get(`${API}/reports/financial-summary`, { params: { start_date: startDate, end_date: endDate } });
export const getGivingStatement = (memberId, startDate, endDate) => 
  axios.get(`${API}/reports/giving-statement/${memberId}`, { params: { start_date: startDate, end_date: endDate } });

// Settings
export const getChurchSettings = () => axios.get(`${API}/settings/church`);
export const updateChurchSettings = (data) => axios.put(`${API}/settings/church`, data);
export const getCategories = () => axios.get(`${API}/settings/categories`);
export const updateCategories = (data) => axios.put(`${API}/settings/categories`, data);

// Users
export const getUsers = () => axios.get(`${API}/users`);
export const updateUserRole = (userId, role) => 
  axios.put(`${API}/users/${userId}/role?role=${role}`);
export const deleteUser = (id) => axios.delete(`${API}/users/${id}`);

// Seed Data
export const seedDemoData = () => axios.post(`${API}/seed-demo-data`);
