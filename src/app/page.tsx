'use client';

import { Github } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function Home() {
  return (
    <div className="font-sans grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
        <h1 className="text-5xl font-extrabold tracking-tight sm:text-[5rem]">
          Manage your tasks with <span className="text-[hsl(280,100%,70%)]">TaskNova</span> App
        </h1>
        <p className="text-2xl text-center text-gray-500 sm:text-left">
          Take control of your tasks and boost your productivity with TaskNova.
        </p>
        <div className="flex flex-col gap-4 sm:flex-row">
          <a
            className="rounded-full bg-[hsl(280,100%,70%)] flex gap-3 px-5 py-3 font-semibold text-white no-underline transition hover:bg-[hsl(280,100%,60%)]"
            href="https://github.com/VinhCterVN/nextjs-task-management.git"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Github/>
            Read Docs
          </a>
          <Link href="/landing">
            <button className="rounded-full bg-gray-200 px-5 py-3 font-semibold text-gray-900 no-underline transition hover:bg-gray-300">
              Start Using TaskNova
            </button>
          </Link>
        </div>
      </main>
      <footer className="row-start-3 flex gap-[24px] flex-wrap items-center justify-center">
        <a
          className="flex items-center gap-2 hover:underline hover:underline-offset-4"
          href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Image aria-hidden src="/file.svg" alt="File icon" width={16} height={16} />
          Learn
        </a>
        <a
          className="flex items-center gap-2 hover:underline hover:underline-offset-4"
          href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Image aria-hidden src="/window.svg" alt="Window icon" width={16} height={16} />
          Examples
        </a>
        <a
          className="flex items-center gap-2 hover:underline hover:underline-offset-4"
          href="https://nextjs.org?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Image aria-hidden src="/globe.svg" alt="Globe icon" width={16} height={16} />
          Go to nextjs.org →
        </a>
      </footer>
    </div>
  );
}
