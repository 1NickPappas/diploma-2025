"use client";

import Link from "next/link";
import { useCurrentAccount } from "@mysten/dapp-kit";
import { ConnectButton } from "@mysten/dapp-kit";

export default function Home() {
  const currentAccount = useCurrentAccount();
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <main className="container mx-auto px-6 md:px-8 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400">
            Trustless IoT Data Management
          </h1>
          <p className="text-xl text-gray-700 dark:text-gray-300 mb-8">
            Privacy-preserving IoT data marketplace with SEAL encryption
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
              <div className="text-3xl mb-4">🔐</div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
                Privacy-First
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Sensor data never touches the blockchain - only cryptographic proofs
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
              <div className="text-3xl mb-4">⚡</div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
                Sui Blockchain
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                High-performance object-centric blockchain with parallel transaction execution
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
              <div className="text-3xl mb-4">🛡️</div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
                Tamper-Proof
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Cryptographic integrity guarantees with SEAL encryption
              </p>
            </div>
          </div>

          <div className="mt-12">
            {currentAccount ? (
              <Link
                href="/dashboard"
                className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-lg transition-colors"
              >
                Get Started
              </Link>
            ) : (
              <div className="inline-block">
                <ConnectButton className="!px-8 !py-3 !text-base !font-semibold" />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
