import api from "./api";

export const getAdminOverview = async () => (await api.get("/admin/overview")).data;
export const getAdminUsers = async (params = {}) => (await api.get("/admin/users", { params })).data;
export const updateAdminUserStatus = async (id, status) => (await api.patch(`/admin/users/${id}/status`, { status })).data;
export const getAdminContent = async (status = "all") => (await api.get("/admin/content", { params: { status } })).data;
export const moderateAdminContent = async (type, id, action, note = "") => (await api.patch(`/admin/content/${type}/${id}`, { action, note })).data;
