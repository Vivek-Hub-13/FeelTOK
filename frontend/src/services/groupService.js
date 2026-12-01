import api from "./api";
export const getGroups = async () => (await api.get("/groups")).data.groups;
export const createGroup = async data => (await api.post("/groups", data)).data.group;
export const getMessages = async groupId => (await api.get(`/groups/${groupId}/messages`)).data;
