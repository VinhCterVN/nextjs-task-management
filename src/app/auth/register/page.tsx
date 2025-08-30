'use client';

import { RegisterForm } from '@/components/register-form';
import { GalleryVerticalEnd } from 'lucide-react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import { redirect } from 'next/navigation';

export default function Register() {
  const { status } = useSession();
  console.log(status);
  
  if (status === 'authenticated') redirect('/dashboard');

  return (
    <div className="grid min-h-svh lg:grid-cols-2 bg-muted">
      <div className="relative p-8 hidden lg:flex justify-center items-center">
        <Image
          src="/register.svg"
          width={600}
          height={600}
          alt="Image"
          className=" object-cover  drop-shadow-2xl drop-shadow-amber-500/20"
        />
      </div>
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-end">
          <a href="/landing" className="flex items-center gap-2 font-medium">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GalleryVerticalEnd className="size-4" />
            </div>
            TaskNova
          </a>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-[24rem] bg-white dark:bg-gray-700 p-8 rounded-md shadow-md">
            <RegisterForm />
          </div>
        </div>
      </div>
    </div>
  );
}
