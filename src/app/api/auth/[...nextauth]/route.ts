import NextAuth from "next-auth";
import GithubProvider from "next-auth/providers/github"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";

 const handler = NextAuth({
	 adapter: PrismaAdapter(prisma),
	 
	providers: [
		GithubProvider({
			clientId: process.env.GITHUB_ID as string,
			clientSecret: process.env.GITHUB_SECRET as string,
		}),
		CredentialsProvider({
			name: "Credentials",
			credentials: {
				email: {label: "Email", type: "email"},
				password: {label: "Password", type: "password"},
			},
			async authorize(credentials) {
				if (!credentials?.email || !credentials?.password) return null;
				
				const user = await prisma.user.findUnique({
					where: { email: credentials.email },
				});
				if (!user || !user.passwordHash) return null;
				
				const isValid = await argon2.verify(user.passwordHash, credentials.password);
				if (!isValid) return null;
				
				return { id: user.id, name: user.name, email: user.email };
			}
		})
	],
	session: {
		strategy: "database"
	},
	pages: {
		signIn: '/auth/signin',
		error: '/auth/error',
		newUser: '/auth/welcome',
	}
})

export {handler as GET, handler as POST};
