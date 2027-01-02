
import { mockUsers } from "../data/mockUsers";

const REQUEST_DELAY = 1200;
const USERS_KEY = "sthapna_mock_users";
const HASH_ITERATIONS = 600000;

// Simulate API request delay.

function delay(ms = REQUEST_DELAY) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// Normalize email addresses.

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

// Convert bytes to hexadecimal.

function toHex(bytes) {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Generate a random password salt.

function generateSalt() {
  const bytes = crypto.getRandomValues(
    new Uint8Array(16)
  );

  return toHex(bytes);
}

// Hash a password using PBKDF2.

async function hashPassword(password, salt) {
  const encoder = new TextEncoder();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: HASH_ITERATIONS,
      hash: "SHA-256",
    },
    key,
    256
  );

  return toHex(new Uint8Array(hash));
}

// Read registered accounts from localStorage.

function getRegisteredUsers() {
  try {
    const storedUsers = localStorage.getItem(USERS_KEY);

    if (!storedUsers) {
      return [];
    }

    const parsedUsers = JSON.parse(storedUsers);

    if (!Array.isArray(parsedUsers)) {
      throw new Error("Invalid stored user data.");
    }

    return parsedUsers;
  } catch {
    throw new Error(
      "Unable to read saved accounts. Please check your browser storage."
    );
  }
}

// Save registered accounts.

function saveRegisteredUsers(users) {
  try {
    localStorage.setItem(
      USERS_KEY,
      JSON.stringify(users)
    );
  } catch {
    throw new Error(
      "Unable to save your account. Please check your browser storage."
    );
  }
}

// Combine demo accounts and registered accounts.

function getUsers() {
  return [
    ...mockUsers,
    ...getRegisteredUsers(),
  ];
}

// Return public user information only.

function getPublicUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatar: user.avatar ?? null,
  };
}

// Get public profiles for selected users.

export function getPublicUsersByIds(userIds) {
  if (!Array.isArray(userIds)) {
    throw new Error("Invalid user IDs.");
  }

  const requestedIds = new Set(userIds);

  return getUsers()
    .filter((user) => requestedIds.has(user.id))
    .map((user) => getPublicUser(user));
}

// Validate a service caller against the current browser session and account.
export function requireAuthenticatedUser(user) {
  let session;

  try {
    session = JSON.parse(sessionStorage.getItem("sthapna_session"));
  } catch {
    throw new Error("Authentication is required.");
  }

  if (!user?.id || session?.id !== user.id || session.role !== user.role) {
    throw new Error("Authentication is required.");
  }

  const account = getPublicUsersByIds([user.id])[0];

  if (!account || account.role !== user.role ||
      !["student", "teacher"].includes(account.role)) {
    throw new Error("Authentication is required.");
  }

  return account;
}

// Login.

export async function loginUser(credentials) {
  await delay();

  const email = normalizeEmail(credentials.email);

  const users = getUsers();

  const user = users.find(
    (item) => item.email === email
  );

  if (!user) {
    throw new Error("Invalid email or password.");
  }

  let isPasswordValid = false;

  // Registered accounts use hashed passwords.

  if (user.passwordHash && user.salt) {
    const enteredPasswordHash = await hashPassword(
      credentials.password,
      user.salt
    );

    isPasswordValid =
      enteredPasswordHash === user.passwordHash;
  } else {
    // Existing demo accounts.

    isPasswordValid =
      user.password === credentials.password;
  }

  if (!isPasswordValid) {
    throw new Error("Invalid email or password.");
  }

  return {
    success: true,
    user: getPublicUser(user),
  };
}

// Registration.

export async function registerUser(userData) {
  await delay();

  const fullName = userData.fullName.trim();
  const email = normalizeEmail(userData.email);
  const password = userData.password;
  const role = userData.role;

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (fullName.length < 2) {
    throw new Error("Please enter a valid full name.");
  }

  if (!emailPattern.test(email)) {
    throw new Error("Please enter a valid email address.");
  }

  if (!password || password.length < 8) {
    throw new Error(
      "Password must contain at least 8 characters."
    );
  }

  if (!["student", "teacher"].includes(role)) {
    throw new Error(
      "Please select a valid account type."
    );
  }

  const existingUser = getUsers().find(
    (user) => user.email === email
  );

  if (existingUser) {
    throw new Error(
      "An account with this email already exists."
    );
  }

  // Generate password hash.

  const salt = generateSalt();

  const passwordHash = await hashPassword(
    password,
    salt
  );

  // Create the new account.

  const newUser = {
    id: crypto.randomUUID(),
    fullName,
    email,
    passwordHash,
    salt,
    role,
    avatar: null,
  };

  // Read the latest saved accounts before writing.

  const registeredUsers = getRegisteredUsers();

  const duplicateUser = registeredUsers.some(
    (user) => user.email === email
  );

  if (duplicateUser) {
    throw new Error(
      "An account with this email already exists."
    );
  }

  // Persist the new account.

  saveRegisteredUsers([
    ...registeredUsers,
    newUser,
  ]);

  return {
    success: true,
    user: getPublicUser(newUser),
  };
}

// Logout.

export async function logoutUser() {
  await delay(500);

  return {
    success: true,
  };
}
