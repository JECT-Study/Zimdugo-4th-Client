import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import type { SearchLockerResultItem } from "#/composites/search/search-list-model";
import type { LockerDetailItem } from "#/entities/locker/model/locker-detail";
import {
  addFavoriteLocker,
  removeFavoriteLocker,
} from "#/shared/api/favorite-lockers";
import { getAuthQueryCacheScope } from "#/shared/lib/auth-query-cache-scope";
import { useAuthPopupStore } from "#/shared/store/authPopupStore";
import { useAuthStore } from "#/shared/store/authStore";
import { collectServerFavoriteByLockerId } from "../lib/collect-server-favorite-state";
import {
  cancelFavoriteQueryCaches,
  patchFavoriteInQueryCaches,
} from "../lib/patch-favorite-query-cache";
import {
  buildFavoriteFlushOperations,
  type FavoriteLockerPending,
  getEffectiveFavorite,
  rollbackFailedFlush,
  toggleFavoritePending,
} from "../model/favorite-locker-session";

export function useFavoriteLockerSession() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.userId);
  const accessToken = useAuthStore((state) => state.getAccessToken());
  const openAuthPopup = useAuthPopupStore((state) => state.openPopup);
  const [pending, setPending] = useState<FavoriteLockerPending>(
    () => new Map(),
  );
  const pendingRef = useRef(pending);
  const detailRequestChainsRef = useRef<Map<number, Promise<void>>>(new Map());
  const detailRequestVersionsRef = useRef<Map<number, number>>(new Map());
  const confirmedDetailFavoriteRef = useRef<Map<number, boolean>>(new Map());
  const authScope = getAuthQueryCacheScope(isAuthenticated, userId);
  const [pendingAuthScope, setPendingAuthScope] = useState(authScope);
  /**
   * 지금 로그인한 계정 범위. 비동기 요청은 시작할 때의 값을 들고 있다가, 보내기 전과
   * 결과를 반영하기 전에 이 값과 비교한다. 그 사이 계정이 바뀌었으면 손대지 않는다.
   * API 인터셉터는 보내는 순간의 토큰을 쓰므로, 비교하지 않으면 앞 계정의 변경이
   * 새 계정 이름으로 나간다.
   */
  const authScopeRef = useRef(authScope);
  authScopeRef.current = authScope;

  /*
   * 대기 중인 변경은 그것을 만든 계정의 것이다. 계정이 바뀌면(로그아웃·다른 계정으로
   * 로그인) 버린다. 앞 계정의 토큰은 이미 없어 그 계정으로 보낼 수 없고, 남겨 두면
   * 다음 flush 가 새 계정의 토큰으로 앞 계정의 변경을 보낸다.
   *
   * 데스크톱은 지도 화면을 떠나지 않고 설정·로그인 모달에서 계정을 바꾸므로, 화면이
   * 내려가며 상태가 사라지는 일에 기댈 수 없다. 렌더 중에 맞춰 flush 가 낡은 값을
   * 보지 않게 한다.
   */
  if (pendingAuthScope !== authScope) {
    setPendingAuthScope(authScope);
    const emptyPending: FavoriteLockerPending = new Map();
    setPending(emptyPending);
    pendingRef.current = emptyPending;
    // 상세 요청의 줄 세우기·확정값도 계정마다 따로 둔다. 새 계정의 요청이 앞 계정의
    // 진행 중 요청을 기다리거나, 앞 계정의 응답으로 확정값을 읽으면 안 된다.
    // 앞 계정의 요청은 새 맵에 자기 것이 없어 정리 단계에서 아무것도 지우지 않는다.
    detailRequestChainsRef.current = new Map();
    detailRequestVersionsRef.current = new Map();
    confirmedDetailFavoriteRef.current = new Map();
  } else {
    pendingRef.current = pending;
  }

  const awaitDetailFavoriteRequests =
    useCallback(async (): Promise<boolean> => {
      let hadChanges = false;

      while (detailRequestChainsRef.current.size > 0) {
        hadChanges = true;
        await Promise.allSettled(detailRequestChainsRef.current.values());
      }

      return hadChanges;
    }, []);

  const getEffectiveIsFavorite = useCallback(
    (lockerId: number, serverIsFavorite?: boolean) =>
      getEffectiveFavorite(pending, lockerId, serverIsFavorite),
    [pending],
  );

  const toggle = useCallback(
    (lockerId: number, next: boolean, serverIsFavorite?: boolean): boolean => {
      if (!isAuthenticated || accessToken == null) {
        openAuthPopup("/");
        return false;
      }

      setPending((currentPending) =>
        toggleFavoritePending(currentPending, lockerId, next, serverIsFavorite),
      );
      return true;
    },
    [accessToken, isAuthenticated, openAuthPopup],
  );

  const flush = useCallback(async (): Promise<{ hadChanges: boolean }> => {
    const currentPending = pendingRef.current;
    const flushAuthScope = authScopeRef.current;
    const detailFlushPromise = awaitDetailFavoriteRequests();

    if (!isAuthenticated || accessToken == null || currentPending.size === 0) {
      return { hadChanges: await detailFlushPromise };
    }

    const serverByLockerId = collectServerFavoriteByLockerId(
      queryClient,
      currentPending.keys(),
      authScope,
    );
    const operations = buildFavoriteFlushOperations(
      currentPending,
      serverByLockerId,
    );

    if (operations.length === 0) {
      setPending(new Map());
      return { hadChanges: await detailFlushPromise };
    }

    const pendingSnapshot = new Map(currentPending);

    const results = await Promise.allSettled(
      operations.map((operation) =>
        operation.action === "add"
          ? addFavoriteLocker(operation.lockerId)
          : removeFavoriteLocker(operation.lockerId),
      ),
    );

    // 응답을 기다리는 사이 계정이 바뀌었으면, 지금 대기 변경과 캐시는 새 계정의 것이다.
    // 앞 계정의 결과로 지우거나 되돌리지 않는다.
    if (authScopeRef.current !== flushAuthScope) {
      await detailFlushPromise;
      return { hadChanges: true };
    }

    const succeededLockerIds: number[] = [];
    const failedLockerIds: number[] = [];

    results.forEach((result, index) => {
      const lockerId = operations[index]?.lockerId;
      if (lockerId == null) {
        return;
      }

      if (result.status === "fulfilled") {
        succeededLockerIds.push(lockerId);
        return;
      }

      failedLockerIds.push(lockerId);
    });

    if (succeededLockerIds.length > 0) {
      await Promise.all(
        succeededLockerIds.map((lockerId) =>
          cancelFavoriteQueryCaches(queryClient, lockerId, authScope),
        ),
      );

      // 캐시 취소를 기다리는 사이에도 계정이 바뀔 수 있다. 바뀌었으면 반영하지 않는다.
      if (authScopeRef.current !== flushAuthScope) {
        await detailFlushPromise;
        return { hadChanges: true };
      }

      for (const lockerId of succeededLockerIds) {
        const nextFavorite = pendingSnapshot.get(lockerId);
        if (nextFavorite === undefined) {
          continue;
        }

        patchFavoriteInQueryCaches(
          queryClient,
          lockerId,
          nextFavorite,
          authScope,
        );
      }

      setPending((latestPending) => {
        const updatedPending = new Map(latestPending);
        for (const lockerId of succeededLockerIds) {
          if (updatedPending.get(lockerId) === pendingSnapshot.get(lockerId)) {
            updatedPending.delete(lockerId);
          }
        }
        return updatedPending;
      });
    }

    if (failedLockerIds.length > 0) {
      setPending((latestPending) =>
        rollbackFailedFlush(latestPending, failedLockerIds, pendingSnapshot),
      );
    }

    await detailFlushPromise;
    return { hadChanges: true };
  }, [
    accessToken,
    authScope,
    awaitDetailFavoriteRequests,
    isAuthenticated,
    queryClient,
  ]);

  const handleSearchFavoriteChange = useCallback(
    (item: SearchLockerResultItem, next: boolean) => {
      const serverIsFavorite = collectServerFavoriteByLockerId(
        queryClient,
        [item.lockerId],
        authScope,
      ).get(item.lockerId);

      toggle(item.lockerId, next, serverIsFavorite);
    },
    [authScope, queryClient, toggle],
  );

  const handleDetailFavoriteChange = useCallback(
    async (
      item: LockerDetailItem,
      next: boolean,
      serverIsFavorite?: boolean,
    ) => {
      if (!isAuthenticated || accessToken == null) {
        openAuthPopup("/");
        return;
      }

      const serverFavorite = serverIsFavorite ?? false;

      if (pendingRef.current.has(item.lockerId)) {
        const updatedPending = new Map(pendingRef.current);
        updatedPending.delete(item.lockerId);
        pendingRef.current = updatedPending;
        setPending(updatedPending);
      }

      if (next === serverFavorite) {
        return;
      }

      const lockerId = item.lockerId;
      const previousRequest = detailRequestChainsRef.current.get(lockerId);
      const requestVersion =
        (detailRequestVersionsRef.current.get(lockerId) ?? 0) + 1;
      detailRequestVersionsRef.current.set(lockerId, requestVersion);

      if (!previousRequest) {
        confirmedDetailFavoriteRef.current.set(lockerId, serverFavorite);
      }

      const requestAuthScope = authScopeRef.current;
      const request = (async () => {
        await cancelFavoriteQueryCaches(queryClient, lockerId, authScope);

        if (detailRequestVersionsRef.current.get(lockerId) === requestVersion) {
          patchFavoriteInQueryCaches(queryClient, lockerId, next, authScope);
        }

        await previousRequest;

        // 앞 요청을 기다리는 사이 계정이 바뀌었으면 보내지 않는다.
        if (authScopeRef.current !== requestAuthScope) {
          return;
        }

        const confirmedFavorite =
          confirmedDetailFavoriteRef.current.get(lockerId) ?? serverFavorite;

        if (confirmedFavorite === next) {
          return;
        }

        try {
          if (next) {
            await addFavoriteLocker(lockerId);
          } else {
            await removeFavoriteLocker(lockerId);
          }
          // 응답을 받는 사이 계정이 바뀌었으면 새 계정의 확정값에 적지 않는다.
          if (authScopeRef.current === requestAuthScope) {
            confirmedDetailFavoriteRef.current.set(lockerId, next);
          }
        } catch {
          if (
            detailRequestVersionsRef.current.get(lockerId) === requestVersion
          ) {
            patchFavoriteInQueryCaches(
              queryClient,
              lockerId,
              confirmedFavorite,
              authScope,
            );
          }
        }
      })();
      const trackedRequest = request.finally(() => {
        if (detailRequestChainsRef.current.get(lockerId) !== trackedRequest) {
          return;
        }

        detailRequestChainsRef.current.delete(lockerId);
        detailRequestVersionsRef.current.delete(lockerId);
        confirmedDetailFavoriteRef.current.delete(lockerId);
      });
      detailRequestChainsRef.current.set(lockerId, trackedRequest);

      await trackedRequest;
    },
    [accessToken, authScope, isAuthenticated, openAuthPopup, queryClient],
  );

  return {
    pending,
    getEffectiveIsFavorite,
    toggle,
    flush,
    handleSearchFavoriteChange,
    handleDetailFavoriteChange,
  };
}
