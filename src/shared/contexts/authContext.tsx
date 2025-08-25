
import { useNavigate } from 'react-router-dom';
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ROUTES } from '@/shared/utils/routes';
import { loginURL } from '@/shared/services/reqUrl.service';
import { httpServices } from '@/shared/services/http.service';

interface User {
    id: string;
    full_name: string;
    email: string;
    phone?: string;
    avatar?: string;
    role?: string;
}

interface LoginResponse {
    token: string;
    user: User;
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<LoginResponse | false>;
    logout: () => void;
    updateProfile: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
    return context;
};

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const navigate = useNavigate();
    const [user, setUser] = useState<User | null>(() => {
        const storedUser = localStorage.getItem('user');
        return storedUser ? JSON.parse(storedUser) : null;
    });

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
    }, []);

    const login = async (email: string, password: string): Promise<LoginResponse | false> => {
        try {
            const response: LoginResponse = await httpServices.postData<LoginResponse>(loginURL, { email, password });
            const data: LoginResponse = response;
            setUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
            localStorage.setItem('token', data.token); // Store token as well
            return data;
        } catch (error) {
            console.error("Login failed:", error);
            return false;
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.clear();
        navigate(ROUTES.login);
    };

    const updateProfile = (userData: Partial<User>) => {
        if (user) setUser({ ...user, ...userData });
    };

    return (
        <AuthContext.Provider value={{
            user,
            isAuthenticated: !!user,
            login,
            logout,
            updateProfile
        }}>
            {children}
        </AuthContext.Provider>
    );
};
