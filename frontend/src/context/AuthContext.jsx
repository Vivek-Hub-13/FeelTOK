import { useState, useEffect } from "react";
import * as authService from "../services/authService";
import * as userService from "../services/userService";

import { AuthContext } from "./useAuth";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Restore user identity through the HTTP-only JWT cookie on refresh.
    useEffect(() => {
        const verifyAuth = async () => {
            try {
                const data = await authService.getCurrentUser();
                if (data?.user) {
                    setUser(data.user);
                }
            } catch {
                // User is not signed in
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        verifyAuth();
    }, []);

    useEffect(() => {
        const clearUser = () => setUser(null);
        window.addEventListener("feeltok:unauthorized", clearUser);
        return () => window.removeEventListener("feeltok:unauthorized", clearUser);
    }, []);

    const login = async (credentials) => {
        const data = await authService.login(credentials);
        setUser(data.user);
        return data.user;
    };

    const register = async (userData) => {
        const data = await authService.register(userData);
        if (data?.user) {
            setUser(data.user);
        }
        return data.user;
    };

    const updateProfile = async (profile) => {
        const data = await userService.updateProfile(profile);
        setUser(data.user);
        return data.user;
    };

    const logout = async () => {
        try {
            await authService.logout();
            setUser(null);
        } catch (error) {
            if (error.status === 401) setUser(null);
            else throw error;
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>
            {children}
        </AuthContext.Provider>
    );
};
