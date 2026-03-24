'use client';

import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { getContract, getReadContract } from '@/lib/contract';

export default function Home() {
  const [account, setAccount] = useState<string | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [lastCheckIn, setLastCheckIn] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connectWallet = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        await loadUserData(accounts[0]);
      } catch (err) {
        setError('Failed to connect wallet');
      }
    } else {
      setError('Please install MetaMask');
    }
  };

  const loadUserData = async (userAddress: string) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = getReadContract(provider);
      const [last, strk] = await contract.getUser(userAddress);
      setLastCheckIn(Number(last));
      setStreak(Number(strk));
    } catch (err) {
      setError('Failed to load user data');
    }
  };

  const checkIn = async () => {
    if (!account) return;
    setLoading(true);
    setError(null);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = getContract(signer);
      const tx = await contract.checkIn();
      await tx.wait();
      await loadUserData(account);
    } catch (err: any) {
      setError(err.message || 'Check-in failed');
    } finally {
      setLoading(false);
    }
  };

  const canCheckIn = () => {
    const now = Math.floor(Date.now() / 1000);
    return now >= lastCheckIn + 86400; // 1 day
  };

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts: string[]) => {
        setAccount(accounts[0] || null);
        if (accounts[0]) loadUserData(accounts[0]);
      });
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-8">
          Daily Check-in Badge
        </h1>

        {!account ? (
          <button
            onClick={connectWallet}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition duration-200"
          >
            Connect Wallet
          </button>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <p className="text-sm text-gray-600">Connected:</p>
              <p className="font-mono text-sm break-all">{account}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg text-center">
                <p className="text-2xl font-bold text-blue-600">{streak}</p>
                <p className="text-sm text-gray-600">Streak</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg text-center">
                <p className="text-sm text-gray-600">Last Check-in</p>
                <p className="text-sm">
                  {lastCheckIn ? new Date(lastCheckIn * 1000).toLocaleDateString() : 'Never'}
                </p>
              </div>
            </div>

            <button
              onClick={checkIn}
              disabled={loading || !canCheckIn()}
              className={`w-full font-semibold py-3 px-6 rounded-lg transition duration-200 ${
                canCheckIn() && !loading
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {loading ? 'Checking in...' : canCheckIn() ? 'Check In' : 'Already checked today'}
            </button>

            {streak >= 1 && (
              <div className="text-center">
                <p className="text-sm text-gray-600">Badge Level:</p>
                <p className="text-lg font-semibold">
                  {streak >= 30 ? 'Legendary' : streak >= 14 ? 'Epic' : streak >= 7 ? 'Rare' : streak >= 3 ? 'Uncommon' : 'Common'}
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
