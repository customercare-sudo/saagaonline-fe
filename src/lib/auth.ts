import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
  CognitoUserSession,
} from 'amazon-cognito-identity-js';

const COGNITO_CONFIG = {
  UserPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || 'ap-southeast-1_1BQKFzF5m',
  ClientId: import.meta.env.VITE_COGNITO_CLIENT_ID || '55rqmd54dphlke870t28ma9nju',
};

const userPool = new CognitoUserPool(COGNITO_CONFIG);

export interface AuthTokens {
  idToken: string;
  accessToken: string;
  refreshToken: string;
}

export interface SignUpData {
  email: string;
  password: string;
  name: string;
  phone?: string;
}

export interface AuthUser {
  email: string;
  name: string;
  phone?: string;
  sub: string;
}

export const authService = {
  signUp: (data: SignUpData): Promise<{ userConfirmed: boolean }> => {
    return new Promise((resolve, reject) => {
      // Normalize email to lowercase for case-insensitive handling
      const normalizedEmail = data.email.toLowerCase().trim();

      const attributeList: CognitoUserAttribute[] = [
        new CognitoUserAttribute({ Name: 'email', Value: normalizedEmail }),
        new CognitoUserAttribute({ Name: 'name', Value: data.name }),
      ];

      if (data.phone) {
        attributeList.push(new CognitoUserAttribute({ Name: 'phone_number', Value: data.phone }));
      }

      userPool.signUp(normalizedEmail, data.password, attributeList, [], (err, result) => {
        if (err) {
          reject(err);
          return;
        }
        // With email verification disabled on the user pool, Cognito auto-confirms
        // the user and result.userConfirmed comes back true — no code is emailed.
        resolve({ userConfirmed: !!result?.userConfirmed });
      });
    });
  },

  confirmSignUp: (email: string, code: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      // Normalize email to lowercase for case-insensitive handling
      const normalizedEmail = email.toLowerCase().trim();
      const cognitoUser = new CognitoUser({ Username: normalizedEmail, Pool: userPool });
      cognitoUser.confirmRegistration(code, true, (err, result) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
  },

  resendConfirmationCode: (email: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      // Normalize email to lowercase for case-insensitive handling
      const normalizedEmail = email.toLowerCase().trim();
      const cognitoUser = new CognitoUser({ Username: normalizedEmail, Pool: userPool });
      cognitoUser.resendConfirmationCode((err, result) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
  },

  signIn: (email: string, password: string): Promise<AuthTokens> => {
    return new Promise((resolve, reject) => {
      // Normalize email to lowercase for case-insensitive handling
      const normalizedEmail = email.toLowerCase().trim();
      
      const authDetails = new AuthenticationDetails({
        Username: normalizedEmail,
        Password: password,
      });

      const cognitoUser = new CognitoUser({ Username: normalizedEmail, Pool: userPool });

      cognitoUser.authenticateUser(authDetails, {
        onSuccess: (session: CognitoUserSession) => {
          const tokens: AuthTokens = {
            idToken: session.getIdToken().getJwtToken(),
            accessToken: session.getAccessToken().getJwtToken(),
            refreshToken: session.getRefreshToken().getToken(),
          };
          
          // Store tokens
          localStorage.setItem('idToken', tokens.idToken);
          localStorage.setItem('accessToken', tokens.accessToken);
          localStorage.setItem('refreshToken', tokens.refreshToken);
          
          resolve(tokens);
        },
        onFailure: (err) => {
          reject(err);
        },
      });
    });
  },

  signOut: (): void => {
    const cognitoUser = userPool.getCurrentUser();
    if (cognitoUser) {
      cognitoUser.signOut();
    }
    localStorage.removeItem('idToken');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  },

  getCurrentUser: (): Promise<AuthUser | null> => {
    return new Promise((resolve) => {
      const cognitoUser = userPool.getCurrentUser();
      if (!cognitoUser) {
        resolve(null);
        return;
      }

      cognitoUser.getSession((err: Error | null, session: CognitoUserSession | null) => {
        if (err || !session?.isValid()) {
          resolve(null);
          return;
        }

        cognitoUser.getUserAttributes((err, attributes) => {
          if (err) {
            resolve(null);
            return;
          }

          const user: AuthUser = {
            email: '',
            name: '',
            sub: '',
          };

          attributes?.forEach((attr) => {
            if (attr.getName() === 'email') user.email = attr.getValue();
            if (attr.getName() === 'name') user.name = attr.getValue();
            if (attr.getName() === 'phone_number') user.phone = attr.getValue();
            if (attr.getName() === 'sub') user.sub = attr.getValue();
          });

          resolve(user);
        });
      });
    });
  },

  refreshSession: (): Promise<AuthTokens | null> => {
    return new Promise((resolve) => {
      const cognitoUser = userPool.getCurrentUser();
      if (!cognitoUser) {
        resolve(null);
        return;
      }

      cognitoUser.getSession((err: Error | null, session: CognitoUserSession | null) => {
        if (err || !session) {
          resolve(null);
          return;
        }

        if (session.isValid()) {
          const tokens: AuthTokens = {
            idToken: session.getIdToken().getJwtToken(),
            accessToken: session.getAccessToken().getJwtToken(),
            refreshToken: session.getRefreshToken().getToken(),
          };
          
          localStorage.setItem('idToken', tokens.idToken);
          localStorage.setItem('accessToken', tokens.accessToken);
          
          resolve(tokens);
        } else {
          resolve(null);
        }
      });
    });
  },

  isAuthenticated: (): boolean => {
    const idToken = localStorage.getItem('idToken');
    return !!idToken;
  },

  forgotPassword: (email: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      // Normalize email to lowercase for case-insensitive handling
      const normalizedEmail = email.toLowerCase().trim();
      const cognitoUser = new CognitoUser({ Username: normalizedEmail, Pool: userPool });
      cognitoUser.forgotPassword({
        onSuccess: () => resolve(),
        onFailure: (err) => reject(err),
      });
    });
  },

  confirmPassword: (email: string, code: string, newPassword: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      // Normalize email to lowercase for case-insensitive handling
      const normalizedEmail = email.toLowerCase().trim();
      const cognitoUser = new CognitoUser({ Username: normalizedEmail, Pool: userPool });
      cognitoUser.confirmPassword(code, newPassword, {
        onSuccess: () => resolve(),
        onFailure: (err) => reject(err),
      });
    });
  },
};
