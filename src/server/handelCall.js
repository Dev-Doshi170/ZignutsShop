

import axios from "axios";
import { Platform, Linking, Alert } from "react-native";
import DeviceInfo from "react-native-device-info";
import { navigate, resetToLogin } from "../router/NavigationService";
import { store } from "../context/store"; // Import your Redux store
import { setLogOut } from "../context/slice/isLoggedInSlice";

const handleCall = async ({ url, data, method, authToken, headers = {}, employeeId }) => {
    console.log("url", url, "data", data, "method", method);

    const platform = Platform.OS; // 'ios' or 'android'
    const appVersion = DeviceInfo.getVersion(); // e.g. '1.0.3'
    // const appVersion = '0.0.9'
    // Base headers
    const baseHeaders = {
        'Content-Type': 'application/json',
        'App-Version': appVersion,
        // 'platform': platform, // 'ios' or 'android'
        'deviceType': platform === 'android' ? 2 : platform === 'ios' ? 3 : undefined, // Add isMobile value based on platform
        ...headers, // Merge any custom headers passed in
    };

    if (authToken) {
        baseHeaders['Authorization'] = `Bearer ${authToken}`;
    }

    // Prepare request parameters
    let requestParams = data || {};

    // Add employeeId to parameters if provided
    if (employeeId) {
        requestParams = {
            ...requestParams,
            employeeId: employeeId
        };
    }

    const config = {
        method: method.toUpperCase(),
        url: url,
        headers: baseHeaders,
    };

    if (['POST', 'PUT', 'DELETE'].includes(config.method)) {
        config.data = requestParams;
    } else if (config.method === 'GET') {
        config.params = requestParams;
    }

    console.log("config", config);

    try {
        const response = await axios(config);
        return response.data;
    } catch (error) {
        console.error('API call error:', `${url}`, error);

        // Handle 440 error code - Session expired or unauthorized
        if (error?.response?.data?.code === 440) {
            console.log("Session expired (440), redirecting to login...");

            // Clear user session/auth data from Redux
            store.dispatch(setLogOut()); // Adjust action type based on your Redux setup

            // Navigate to login screen
            // navigate('LoginScreen');

            return {
                error: true,
                status: 440,
                message: 'Session expired. Please login again.'
            };
        }

        // Handle 426 error code - App update required
        if (error?.response?.data?.code === 426) {
            console.log("App update required (426), redirecting to Play Store...");

            const playStoreUrl = 'https://play.google.com/store/apps/details?id=com.qpaix.GS';

            try {
                // Show alert to user before redirecting
                Alert.alert(
                    'Update Required',
                    'A new version of the app is available. Please update to continue.',
                    [
                        {
                            text: 'Cancel',
                            style: 'cancel',
                        },
                        {
                            text: 'Update Now',
                            onPress: async () => {
                                const canOpen = await Linking.canOpenURL(playStoreUrl);
                                if (canOpen) {
                                    await Linking.openURL(playStoreUrl);
                                } else {
                                    console.error('Cannot open Play Store URL');
                                    Alert.alert('Error', 'Cannot open Play Store. Please update the app manually.');
                                }
                            },
                        },
                    ]
                );
            } catch (linkingError) {
                console.error('Error opening Play Store:', linkingError);
                Alert.alert('Error', 'Cannot open Play Store. Please update the app manually.');
            }

            return {
                error: true,
                status: 426,
                message: 'App update required. Please update to continue.'
            };
        }

        return error.response;
    }
};

export default handleCall;
