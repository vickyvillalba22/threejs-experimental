"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { getFirebaseServices, hasFirebaseConfig } from "@/lib/firebase";

const DEMO_WISHES_COLLECTION = "wishes_muestra";
const MAX_WISH_LENGTH = 280;
const MAX_REMOTE_WISHES = 120;

function createLocalWish(text) {
  return {
    id: `demo-local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text: text.slice(0, MAX_WISH_LENGTH),
  };
}

export function useDemoWishes(setWishes) {
  const [ready, setReady] = useState(!hasFirebaseConfig);
  const [isSaving, setIsSaving] = useState(false);
  const pendingWishesRef = useRef(new Map());

  useEffect(() => {
    if (!hasFirebaseConfig) {
      return undefined;
    }

    const services = getFirebaseServices();
    if (!services) {
      return undefined;
    }

    let isActive = true;
    let unsubscribeWishes;

    function subscribeToWishes(user) {
      if (!user || !isActive) return;

      const wishesQuery = query(
        collection(services.db, DEMO_WISHES_COLLECTION),
        limit(MAX_REMOTE_WISHES),
      );

      unsubscribeWishes = onSnapshot(
        wishesQuery,
        (snapshot) => {
          const remoteWishes = snapshot.docs
            .map((wishDocument) => {
              const data = wishDocument.data();
              return {
                id: wishDocument.id,
                text: typeof data.text === "string" ? data.text : "",
                createdAt:
                  typeof data.createdAt?.toMillis === "function"
                    ? data.createdAt.toMillis()
                    : typeof data.createdAt?.seconds === "number"
                      ? data.createdAt.seconds * 1000
                      : 0,
              };
            })
            .filter((wish) => wish.text)
            .sort((firstWish, secondWish) => secondWish.createdAt - firstWish.createdAt)
            .map(({ createdAt, ...wish }) => wish);

          setWishes([
            ...remoteWishes,
            ...pendingWishesRef.current.values(),
          ]);
          setReady(true);
        },
        (error) => {
          console.warn("No se pudieron cargar los deseos de la demo.", error);
          setReady(true);
        },
      );
    }

    const unsubscribeAuth = onAuthStateChanged(
      services.auth,
      (user) => {
        if (user) {
          subscribeToWishes(user);
          return;
        }

        signInAnonymously(services.auth).catch((error) => {
          console.warn("No se pudo iniciar la sesión anónima de la demo.", error);
          setReady(true);
        });
      },
    );

    return () => {
      isActive = false;
      unsubscribeAuth();
      unsubscribeWishes?.();
    };
  }, [setWishes]);

  const saveWish = useCallback((value) => {
    const text = value.trim().slice(0, MAX_WISH_LENGTH);
    if (!text) return false;

    const localWish = createLocalWish(text);
    pendingWishesRef.current.set(localWish.id, localWish);
    setWishes((currentWishes) => {
      return [...currentWishes, localWish];
    });

    if (!hasFirebaseConfig) {
      pendingWishesRef.current.delete(localWish.id);
      return false;
    }

    const services = getFirebaseServices();
    if (!services) {
      pendingWishesRef.current.delete(localWish.id);
      return false;
    }

    setIsSaving(true);

    void (async () => {
      try {
        const user = services.auth.currentUser;
        if (!user) {
          pendingWishesRef.current.delete(localWish.id);
          return;
        }

        await addDoc(
          collection(services.db, DEMO_WISHES_COLLECTION),
          {
            text,
            userId: user.uid,
            createdAt: serverTimestamp(),
            source: "demo",
          },
        );

        const remoteWish = {
          id: wishDocument.id,
          text,
        };
        pendingWishesRef.current.delete(localWish.id);
        setWishes((currentWishes) => {
          const nextWishes = currentWishes
            .filter(
              (wish) =>
                wish.id !== localWish.id && wish.id !== wishDocument.id,
            );
          nextWishes.push(remoteWish);
          return nextWishes;
        });
      } catch (error) {
        console.warn("No se pudo guardar el deseo de la demo.", error);
      } finally {
        setIsSaving(false);
      }
    })();

    return localWish.id;
  }, [setWishes]);

  return {
    isSaving,
    ready,
    saveWish,
  };
}
