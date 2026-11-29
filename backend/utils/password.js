import bcrypt, { hash } from "bcryptjs"

const SALT_ROUNDS = 12

// helper functions for hashing and verifying passwords
export async function hashPassword(plainTextPassword) {
	const hashedPassword = await bcrypt.hash(plainTextPassword, SALT_ROUNDS)
	return hashedPassword
}

export async function verifyPassword(plainPassword, storedHash) {
	const isMatch = await bcrypt.compare(plainPassword, storedHash)
	return isMatch
}