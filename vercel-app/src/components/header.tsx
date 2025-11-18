"use client";

import Link from "next/link";
import { ConnectButton, useCurrentAccount } from "@mysten/dapp-kit";
import { Badge } from "@/components/ui/badge";
import { formatAddress } from "@/lib/mock-data";

export function Header() {
  const currentAccount = useCurrentAccount();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-600" />
            <span className="font-bold text-xl">IoT Health Sui</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm">
            <Link
              href="/dashboard"
              className="text-foreground/60 hover:text-foreground transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/devices"
              className="text-foreground/60 hover:text-foreground transition-colors"
            >
              My Devices
            </Link>
            <Link
              href="/marketplace"
              className="text-foreground/60 hover:text-foreground transition-colors"
            >
              Marketplace
            </Link>
            <Link
              href="/verify"
              className="text-foreground/60 hover:text-foreground transition-colors"
            >
              Verify
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {currentAccount && (
            <Badge variant="outline" className="hidden sm:flex">
              {formatAddress(currentAccount.address)}
            </Badge>
          )}
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}
