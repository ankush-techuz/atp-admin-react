import axios from 'axios';
import { getData } from '@/shared/utils/helper';
import { CONSTANT } from '@/shared/utils/constant';
import { ROUTES } from '../utils/routes';
import { toast } from '@/components/ui/use-toast';

const baseUrl = (import.meta).env.VITE_API_BASE_URL;
type headerType = { [key: string]: string; };
const defaultHeaders = { 'Content-Type': 'application/json', };

axios.interceptors.request.use(async (config) => {
	const token = getData(CONSTANT.ACCESS_TOKEN);
	if (token) config.headers.authorization = `Bearer ${token}`;
	config.baseURL = baseUrl;
	config.headers['Access-Control-Allow-Origin'] = '*';
	return config;
}, (error) => {
	return Promise.reject(error);
});

axios.interceptors.response.use((response) => {
	if (response?.data && typeof response.data === 'object' && 'result' in response.data && 'pagination' in response.data && typeof response.data.pagination === 'object' && 'total' in response.data.pagination) {
		return { data: response.data.result, total: response.data.pagination.total };
	}
	if (response?.data && typeof response.data === 'object' && 'data' in response.data) {
		return response.data.data;
	}
	return response?.data;
},
	(error) => {
		if (error.response && (error.response.status === 401 || error.response.status === 500)) {
			localStorage.clear();
			window.location.replace(ROUTES.login);
			toast({
				title: "Unauthorized",
				description: "Your session has expired. Please log in again.",
				variant: "destructive",
			});
		}
		throw error?.response?.data;
	}
);

export const httpServices = {
	getData: async <T>(reqUrl: string, params = {}): Promise<T> => {
		const response = await axios.get(reqUrl, { params });
		return response as T;
	},
	postData: async <T>(reqUrl: string, data = {}, headers?: headerType): Promise<T> => {
		const response = await axios.post(reqUrl, data, { headers: { ...defaultHeaders, ...headers } });
		return response as T;
	},
	putData: async <T>(reqUrl: string, data = {}, headers?: headerType): Promise<T> => {
		const response = await axios.put(reqUrl, data, { headers: { ...defaultHeaders, ...headers } });
		return response as T;
	},
	patchData: async <T>(reqUrl: string, data = {}, headers?: headerType): Promise<T> => {
		const response = await axios.patch(reqUrl, data, { headers: { ...defaultHeaders, ...headers } });
		return response as T;
	},
	deleteData: async <T>(reqUrl: string, params = {}): Promise<T> => {
		const response = await axios.delete(reqUrl, { data: params });
		return response as T;
	}
}
