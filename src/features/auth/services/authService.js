
import { mockUsers } from "../data/mockUsers";

const REQUEST_DELAY = 1200;

const users = mockUsers.map((user) => ({ ...user }));

function delay(ms = REQUEST_DELAY) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function getPublicUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
  };
}

// Login

export async function loginUser(credentials) {
  await delay();

  const email = normalizeEmail(credentials.email);

  const user = users.find(
    (item) =>
      item.email === email &&
      item.password === credentials.password
  );

  if (!user) {
    throw new Error("Invalid email or password.");
  }

  return {
    success: true,
    user: getPublicUser(user),
  };
}

// Registration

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
    throw new Error("Please select a valid account type.");
  }

  const existingUser = users.find(
    (user) => user.email === email
  );

  if (existingUser) {
    throw new Error(
      "An account with this email already exists."
    );
  }

  const newUser = {
    id: crypto.randomUUID(),
    fullName,
    email,
    password,
    role,
    avatar: null,
  };

  users.push(newUser);

  return {
    success: true,
    user: getPublicUser(newUser),
  };
}

// Logout

export async function logoutUser() {
  await delay(500);

  return {
    success: true,
  };
}
