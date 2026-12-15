"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged, signOut } from "firebase/auth";
import { ref, get } from "firebase/database";
import { auth, database } from "./firebase";
import { useRouter, usePathname } from "next/navigation";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  whitelistChecked: boolean;
  isSuperUser: boolean; // Added super whitelist state
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  whitelistChecked: false,
  isSuperUser: false,
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [whitelistChecked, setWhitelistChecked] = useState(false);
  const [isSuperUser, setIsSuperUser] = useState(false); // Local state hook
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const sanitizedEmail = firebaseUser.email
            ? firebaseUser.email.replace(/\./g, ",")
            : "";

          // 1. Verify standard whitelist
          const whitelistRef = ref(database, "whitelist");
          const whitelistSnapshot = await get(whitelistRef);

          let isWhitelisted = false;
          if (whitelistSnapshot.exists()) {
            const whitelistData = whitelistSnapshot.val();
            if (whitelistData[sanitizedEmail] !== undefined) {
              isWhitelisted = true;
            } else {
              const values = Object.values(whitelistData);
              if (values.includes(firebaseUser.email)) {
                isWhitelisted = true;
              }
            }
          }

          if (isWhitelisted) {
            // 2. Verify Super Whitelist status
            const superWhitelistRef = ref(database, "superWhitelist");
            const superSnapshot = await get(superWhitelistRef);
            let isSuper = false;

            if (superSnapshot.exists()) {
              const superData = superSnapshot.val();
              if (superData[sanitizedEmail] !== undefined) {
                isSuper = true;
              } else {
                const superValues = Object.values(superData);
                if (superValues.includes(firebaseUser.email)) {
                  isSuper = true;
                }
              }
            }

            setUser(firebaseUser);
            setIsSuperUser(isSuper);
            setWhitelistChecked(true);
            if (pathname === "/") {
              router.push("/scouting");
            }
          } else {
            await signOut(auth);
            setUser(null);
            setIsSuperUser(false);
            setWhitelistChecked(false);
            alert(
              "Unauthorized: Email is not registered on this workspace's whitelist.",
            );
            router.push("/");
          }
        } catch (error) {
          console.error("Access restriction check failed:", error);
          await signOut(auth);
          setUser(null);
          setIsSuperUser(false);
          setWhitelistChecked(false);
          router.push("/");
        }
      } else {
        setUser(null);
        setIsSuperUser(false);
        setWhitelistChecked(false);
        if (pathname !== "/") {
          router.push("/");
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [pathname, router]);

  return (
    <AuthContext.Provider
      value={{ user, loading, whitelistChecked, isSuperUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}
