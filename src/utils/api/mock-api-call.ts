import { userMockData, jwtMockData} from "src/consts/mock-data";

type MockAuthResponse = {
  token: typeof jwtMockData;
  user: typeof userMockData;
};

export const loginMockApiCall = async (): Promise<MockAuthResponse> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        token: jwtMockData,
        user: userMockData
      });
    }, 2000);
  });
};

export const resendOtpMockApiCall = async (): Promise<MockAuthResponse> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        token: jwtMockData,
        user: {
          ...userMockData,
        },
      });
    }, 2000);
  });
};
