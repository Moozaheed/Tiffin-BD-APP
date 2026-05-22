import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors } from '../../constants/colors';
import { Spacing } from '../../constants/spacing';
import { Typography } from '../../constants/typography';
import { fetchOrders } from '../../lib/api/orders';
import { fetchBranch } from '../../lib/api/branches';
import { useAuthStore } from '../../store/auth.store';
import { useOrderQueueStore } from '../../store/order-queue.store';
import type { Order, OrderSource, OrderStatus } from '../../types/order';
import type { MainStackParamList } from '../../app/types';

type Props = NativeStackScreenProps<MainStackParamList, 'Dashboard'>;

type Filter = OrderStatus | 'ALL';

const STATUS_FILTERS: { label: string; value: Filter }[] = [
  { label: 'All',       value: 'ALL'       },
  { label: 'Pending',   value: 'PENDING'   },
  { label: 'Accepted',  value: 'ACCEPTED'  },
  { label: 'Escalated', value: 'ESCALATED' },
];

const SOURCE_FILTERS: { label: string; value: OrderSource | 'ALL' }[] = [
  { label: 'All Sources', value: 'ALL'        },
  { label: 'Website',     value: 'WEBSITE'    },
  { label: 'Foodpanda',   value: 'FOODPANDA'  },
  { label: 'Pathao',      value: 'PATHAO'     },
  { label: 'Foodie',      value: 'FOODIE'     },
  { label: 'Chilli POS',  value: 'CHILLI_POS' },
];

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; bg: string }> = {
  PENDING:   { label: 'Pending',   color: '#ED7446', bg: '#fde8de' },
  ACCEPTED:  { label: 'Accepted',  color: '#16a34a', bg: '#dcfce7' },
  ESCALATED: { label: 'Escalated', color: '#9333ea', bg: '#f3e8ff' },
};

const BORDER_COLOR: Record<OrderStatus, string> = {
  PENDING:   '#ED7446',
  ACCEPTED:  '#22C55E',
  ESCALATED: '#A855F7',
};

const SOURCE_CONFIG: Record<OrderSource, { label: string; color: string; bg: string }> = {
  WEBSITE:    { label: 'Website',    color: '#b45309', bg: '#fef3c7' },
  FOODPANDA:  { label: 'Foodpanda',  color: '#be185d', bg: '#fce7f3' },
  PATHAO:     { label: 'Pathao',     color: '#b91c1c', bg: '#fee2e2' },
  FOODIE:     { label: 'Foodie',     color: '#c2410c', bg: '#ffedd5' },
  CHILLI_POS: { label: 'Chilli POS', color: '#4b5563', bg: '#f3f4f6' },
};

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function absoluteTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-GB', {
    hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short',
  });
}

function formatBDT(amount: number): string {
  return `৳${Number(amount).toLocaleString('en-IN')}`;
}

function MapPinIcon({ size = 18, color = Colors.brandPrimary }: { size?: number; color?: string }) {
  const headSize = Math.round(size * 0.72);
  const tailWidth = Math.round(size * 0.22);
  const tailHeight = size - headSize;
  return (
    <View style={{ width: headSize, height: size, alignItems: 'center' }}>
      <View
        style={{
          width: headSize,
          height: headSize,
          borderRadius: headSize / 2,
          backgroundColor: color,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: headSize * 0.38,
            height: headSize * 0.38,
            borderRadius: headSize * 0.19,
            backgroundColor: Colors.bgBase,
          }}
        />
      </View>
      <View
        style={{
          width: tailWidth,
          height: tailHeight,
          backgroundColor: color,
          borderBottomLeftRadius: tailWidth / 2,
          borderBottomRightRadius: tailWidth / 2,
        }}
      />
    </View>
  );
}

function PlatformBadge({ source }: { source: OrderSource }) {
  const cfg = SOURCE_CONFIG[source];
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <View style={[styles.badge, styles.badgeRound, { backgroundColor: cfg.bg }]}>
      <View style={[styles.badgeDot, { backgroundColor: cfg.color }]} />
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}


function OrderCard({ order, onPress }: { order: Order; onPress: () => void }) {
  const isPending = order.status === 'PENDING';
  const itemCount = order.items.length;
  const itemSummary =
    order.items
      .slice(0, 2)
      .map((i) => i.name)
      .join(', ') + (itemCount > 2 ? ` +${itemCount - 2} more` : '');

  return (
    <Pressable
      style={[
        styles.card,
        { borderLeftColor: BORDER_COLOR[order.status] },
        isPending && styles.cardPending,
      ]}
      onPress={onPress}
      android_ripple={{ color: Colors.brandLight }}>

      {/* Top row: platform + status badges, relative time */}
      <View style={styles.cardTop}>
        <View style={styles.badgeRow}>
          <PlatformBadge source={order.source} />
          <StatusBadge status={order.status} />
        </View>
        <Text style={styles.relativeTime} numberOfLines={1}>
          {relativeTime(order.createdAt)}
        </Text>
      </View>

      {/* Middle: customer + amount */}
      <View style={styles.cardMiddle}>
        <View style={styles.cardLeft}>
          <Text style={styles.customerName} numberOfLines={1}>
            {order.customer.name}
          </Text>
          <Text style={styles.itemsSummary} numberOfLines={1}>
            {itemCount} {itemCount === 1 ? 'item' : 'items'} · {itemSummary}
          </Text>
        </View>
        <Text style={styles.amount}>{formatBDT(order.totalAmount)}</Text>
      </View>

      {/* Bottom: branch name + external ID */}
      <View style={styles.cardBottom}>
        {order.branchName ? (
          <View style={styles.branchBadge}>
            <Text style={styles.branchText}>{order.branchName}</Text>
          </View>
        ) : (
          <View />
        )}
        <Text style={styles.externalId}>#{order.externalId}</Text>
      </View>
    </Pressable>
  );
}

function OrderSkeleton() {
  return (
    <View style={styles.skeleton}>
      <View style={styles.skeletonTop} />
      <View style={styles.skeletonMid} />
      <View style={styles.skeletonBot} />
    </View>
  );
}

export function DashboardScreen({ navigation }: Props) {
  const { orders, isLoading, error, setOrders, setLoading, setError } = useOrderQueueStore();
  const branchId = useAuthStore((s) => s.branchId);
  const [branchName, setBranchName] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [sourceFilter, setSourceFilter] = useState<OrderSource | 'ALL'>('ALL');

  useEffect(() => {
    if (!branchId) return;
    fetchBranch(branchId)
      .then((b) => setBranchName(b.name))
      .catch(() => {});
  }, [branchId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOrders({ limit: 100 });
      setOrders(data);
    } catch {
      setError('Could not load orders.');
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setOrders]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await fetchOrders({ limit: 100 });
      setOrders(data);
      setError(null);
    } catch {
      setError('Could not load orders.');
    } finally {
      setRefreshing(false);
    }
  }, [setOrders, setError]);

  // Counts per status (before source filter so chips always show meaningful numbers)
  const pendingCount   = orders.filter((o) => o.status === 'PENDING').length;
  const acceptedCount  = orders.filter((o) => o.status === 'ACCEPTED').length;
  const escalatedCount = orders.filter((o) => o.status === 'ESCALATED').length;

  const counts: Record<Filter, number> = {
    ALL:       orders.length,
    PENDING:   pendingCount,
    ACCEPTED:  acceptedCount,
    ESCALATED: escalatedCount,
  };

  const displayed = orders.filter((o) => {
    if (filter !== 'ALL' && o.status !== filter) return false;
    if (sourceFilter !== 'ALL' && o.source !== sourceFilter) return false;
    return true;
  });

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const renderHeader = () => (
    <View style={styles.feedHeader}>
      {/* Branch identity + live badge */}
      <View style={styles.pageHeader}>
        <View style={styles.branchRow}>
          <MapPinIcon size={18} />
          <Text style={styles.branchName} numberOfLines={1}>
            {branchName ?? '—'}
          </Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>
      <Text style={styles.dateText}>{today}</Text>

      {/* Status filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}>
        {STATUS_FILTERS.map(({ label, value }) => {
          const isActive = filter === value;
          const count = counts[value];
          return (
            <Pressable
              key={value}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => setFilter(value)}>
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {label}
              </Text>
              {count > 0 && (
                <View style={[
                  styles.chipCount,
                  isActive ? styles.chipCountActive : (value === 'PENDING' ? styles.chipCountPending : null),
                ]}>
                  <Text style={[
                    styles.chipCountText,
                    isActive ? styles.chipCountTextActive : (value === 'PENDING' ? styles.chipCountTextPending : null),
                  ]}>
                    {count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Source filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}>
        {SOURCE_FILTERS.map(({ label, value }) => {
          const isActive = sourceFilter === value;
          return (
            <Pressable
              key={value}
              style={[styles.chip, styles.chipSquare, isActive && styles.chipActive]}
              onPress={() => setSourceFilter(value)}>
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Error banner */}
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );

  if (isLoading && !refreshing) {
    return (
      <View style={styles.container}>
        {renderHeader()}
        <View style={styles.skeletonList}>
          {[1, 2, 3, 4].map((k) => <OrderSkeleton key={k} />)}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={displayed}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No orders</Text>
            <Text style={styles.emptySubtitle}>
              {filter !== 'ALL' || sourceFilter !== 'ALL'
                ? 'No orders match the current filters.'
                : 'Orders will appear here when they come in.'}
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.brandPrimary]}
            tintColor={Colors.brandPrimary}
          />
        }
        showsVerticalScrollIndicator={false}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgSurface,
  },

  // Page header
  feedHeader: {
    backgroundColor: Colors.bgBase,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderDefault,
    marginBottom: Spacing[2],
  },
  pageHeader: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[1],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1],
    flex: 1,
    marginRight: Spacing[3],
  },
  branchName: {
    fontSize: Typography.sizeLg,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
    flex: 1,
  },
  dateText: {
    fontSize: Typography.sizeSm,
    color: Colors.textSecondary,
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[2],
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#dcfce7',
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
    borderRadius: 20,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
  },
  liveText: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: '#15803d',
  },

  // Filter chips
  filterRow: {
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[3],
    gap: Spacing[2],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing[3],
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    backgroundColor: Colors.bgBase,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 1,
  },
  chipSquare: {
    borderRadius: 6,
  },
  chipActive: {
    backgroundColor: Colors.brandPrimary,
    borderColor: Colors.brandPrimary,
    elevation: 0,
    shadowOpacity: 0,
  },
  chipText: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightMedium,
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.textInverse,
  },
  chipCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipCountActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  chipCountPending: {
    backgroundColor: '#fde8de',
  },
  chipCountText: {
    fontSize: 11,
    fontWeight: Typography.weightBold,
    color: Colors.textSecondary,
  },
  chipCountTextActive: {
    color: Colors.textInverse,
  },
  chipCountTextPending: {
    color: Colors.brandPrimary,
  },

  // Error banner
  errorBanner: {
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[3],
    padding: Spacing[3],
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorBannerText: {
    fontSize: Typography.sizeSm,
    color: Colors.statusCancelled,
  },

  // Order card
  listContent: {
    paddingBottom: Spacing[8],
  },
  card: {
    backgroundColor: Colors.bgBase,
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[3],
    borderRadius: 12,
    borderLeftWidth: 4,
    padding: Spacing[4],
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
  },
  cardPending: {
    elevation: 2,
    shadowOpacity: 0.1,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[3],
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    flexWrap: 'wrap',
  },
  relativeTime: {
    fontSize: Typography.sizeXs,
    color: Colors.textSecondary,
    flexShrink: 0,
  },
  cardMiddle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing[3],
    marginBottom: Spacing[2],
  },
  cardLeft: {
    flex: 1,
  },
  customerName: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightSemibold,
    color: Colors.textPrimary,
  },
  itemsSummary: {
    fontSize: Typography.sizeXs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  amount: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
    flexShrink: 0,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing[1],
  },
  branchBadge: {
    backgroundColor: Colors.brandLight,
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
    borderRadius: 20,
  },
  branchText: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightMedium,
    color: Colors.brandPrimary,
  },
  externalId: {
    fontSize: Typography.sizeXs,
    fontFamily: 'monospace',
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
  },

  // Badges
  badge: {
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeRound: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 20,
  },
  badgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightMedium,
  },

  // Skeleton
  skeletonList: {
    paddingTop: Spacing[2],
  },
  skeleton: {
    backgroundColor: Colors.bgBase,
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[3],
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: Colors.borderDefault,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  skeletonTop: {
    height: 20,
    width: '60%',
    borderRadius: 6,
    backgroundColor: '#f1f5f9',
  },
  skeletonMid: {
    height: 16,
    width: '80%',
    borderRadius: 6,
    backgroundColor: '#f1f5f9',
  },
  skeletonBot: {
    height: 14,
    width: '40%',
    borderRadius: 6,
    backgroundColor: '#f1f5f9',
  },

  // Empty state
  empty: {
    paddingTop: Spacing[16],
    alignItems: 'center',
    paddingHorizontal: Spacing[6],
  },
  emptyTitle: {
    fontSize: Typography.sizeLg,
    fontWeight: Typography.weightSemibold,
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  emptySubtitle: {
    fontSize: Typography.sizeSm,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

});
