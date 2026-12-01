import api from "./api";

export const register = async ({ email, password, displayName, invitationCode }) => {
    const response = await api.post("/auth/register", { email, password, displayName, invitationCode });
    return response.data;
};

export const verifyInvitation = async (code) => {
    const response = await api.post("/invitations/verify", { code });
    return response.data;
};

export const login = async ({ email, password }) => {
    const response = await api.post("/auth/login", { email, password });
    return response.data;
};

export const logout = async () => {
    const response = await api.post("/auth/logout");
    return response.data;
};

export const getCurrentUser = async () => {
    const response = await api.get("/auth/me");
    return response.data;
};
