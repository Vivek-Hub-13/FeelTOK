import api from "./api";

export async function searchUsers(query, signal) {
    const response = await api.get("/users/search", { params: { q: query }, signal });
    return response.data.users;
}

export async function updateProfile({ displayName, bio, personalStory }) {
    const response = await api.patch("/users/me", { displayName, bio, personalStory });
    return response.data;
}
