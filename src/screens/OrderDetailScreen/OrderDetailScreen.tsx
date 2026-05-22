import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors } from '../../constants/colors';
import { Spacing } from '../../constants/spacing';
import { Typography } from '../../constants/typography';
import { fetchOrderById, acceptOrder } from '../../lib/api/orders';
import { printOrder } from '../../lib/printer/print-order';
import { useOrderQueueStore } from '../../store/order-queue.store';
import type { Order, OrderHistoryEntry, OrderSource, OrderStatus } from '../../types/order';
import type { MainStackParamList } from '../../app/types';

type Props = NativeStackScreenProps<MainStackParamList, 'OrderDetail'>;

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; bg: string }> = {
  PENDING:   { label: 'Pending',   color: '#ED7446', bg: '#fde8de' },
  ACCEPTED:  { label: 'Accepted',  color: '#16a34a', bg: '#dcfce7' },
  ESCALATED: { label: 'Escalated', color: '#9333ea', bg: '#f3e8ff' },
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

function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function PrintIcon() {
  return (
    // Simple printer SVG approximated with View shapes
    <View style={styles.printIcon}>
      {/* Paper top */}
      <View style={styles.printIconPaperTop} />
      {/* Printer body */}
      <View style={styles.printIconBody} />
      {/* Paper bottom */}
      <View style={styles.printIconPaperBottom} />
    </View>
  );
}

function Timeline({ history }: { history: OrderHistoryEntry[] }) {
  return (
    <View>
      {history.map((entry, idx) => (
        <View key={entry.id} style={styles.timelineEntry}>
          <View style={styles.timelineLeft}>
            <View style={[
              styles.timelineDot,
              idx === history.length - 1 && styles.timelineDotActive,
            ]} />
            {idx < history.length - 1 && <View style={styles.timelineLine} />}
          </View>
          <View style={styles.timelineContent}>
            <Text style={styles.timelineStatus}>{entry.status}</Text>
            {entry.note ? <Text style={styles.timelineNote}>{entry.note}</Text> : null}
            <Text style={styles.timelineTime}>{absoluteTime(entry.changedAt)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function OrderDetailScreen({ route, navigation }: Props) {
  const { orderId } = route.params;
  const { updateOrderStatus } = useOrderQueueStore();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchOrderById(orderId)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderId]);

  useEffect(() => {
    if (order) {
      navigation.setOptions({ title: `#${order.externalId}` });
    }
  }, [order, navigation]);

  const handleAccept = useCallback(async () => {
    if (!order || order.status !== 'PENDING') return;
    Alert.alert('Accept Order', 'Mark this order as accepted?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Accept',
        onPress: async () => {
          setAccepting(true);
          try {
            const updated = await acceptOrder(orderId);
            setOrder(updated);
            updateOrderStatus(orderId, updated.status, {
              acceptedAt: updated.acceptedAt ?? undefined,
              acceptedBy: updated.acceptedBy ?? undefined,
            });
          } catch {
            Alert.alert('Error', 'Could not accept order. Please try again.');
          } finally {
            setAccepting(false);
          }
        },
      },
    ]);
  }, [order, orderId, updateOrderStatus]);

  const handlePrint = useCallback(async () => {
    if (!order) return;
    setPrinting(true);
    try {
      await printOrder(order);
    } catch (err) {
      Alert.alert(
        'Print Failed',
        'Could not send to printer. Make sure the Sunmi printer is ready and try again.',
      );
    } finally {
      setPrinting(false);
    }
  }, [order]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.brandPrimary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Could not load order.</Text>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const statusCfg = STATUS_CONFIG[order.status];
  const sourceCfg = SOURCE_CONFIG[order.source];
  const isPending = order.status === 'PENDING';
  const customerNote =
    order.customer.notes ||
    order.customer.note ||
    (order.rawPayload?.note as string | undefined);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Highlighted Order ID — prominent for cross-matching */}
        <View style={styles.orderIdBlock}>
          <Text style={styles.orderIdLabel}>ORDER ID</Text>
          <Text style={styles.orderIdValue}>#{order.externalId}</Text>
        </View>

        {/* Order summary card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={styles.badgeRow}>
              <View style={[styles.badge, { backgroundColor: sourceCfg.bg }]}>
                <Text style={[styles.badgeText, { color: sourceCfg.color }]}>{sourceCfg.label}</Text>
              </View>
              <View style={[styles.badge, styles.badgeRound, { backgroundColor: statusCfg.bg }]}>
                <View style={[styles.badgeDot, { backgroundColor: statusCfg.color }]} />
                <Text style={[styles.badgeText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
              </View>
            </View>
            <View style={styles.amountBlock}>
              <Text style={styles.totalAmount}>{formatBDT(order.totalAmount)}</Text>
              {order.orderType ? (
                <Text style={styles.orderType}>{order.orderType.replace('_', ' ')}</Text>
              ) : null}
            </View>
          </View>

          <Text style={styles.timestamps}>
            {absoluteTime(order.createdAt)} · {relativeTime(order.createdAt)}
          </Text>
        </View>

        {/* Items */}
        <View style={styles.section}>
          <SectionLabel>Order Items</SectionLabel>
          {order.items.map((item, idx) => (
            <View
              key={idx}
              style={[
                styles.itemRow,
                idx < order.items.length - 1 && styles.itemRowBorder,
              ]}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>
                  {item.name}
                  <Text style={styles.itemQty}> × {item.quantity}</Text>
                </Text>
                {item.notes ? (
                  <Text style={styles.itemNotes}>{item.notes}</Text>
                ) : null}
              </View>
              {item.price > 0 ? (
                <Text style={styles.itemPrice}>
                  {formatBDT(item.price * item.quantity)}
                </Text>
              ) : null}
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatBDT(order.totalAmount)}</Text>
          </View>
        </View>

        {/* Customer & Delivery */}
        <View style={styles.section}>
          <SectionLabel>Customer &amp; Delivery</SectionLabel>
          <Row label="Name"       value={order.customer.name} />
          <Row label="Phone"      value={order.customer.phone} />
          <Row label="Address"    value={order.customer.address} />
          <Row label="Area"       value={order.customer.deliveryArea} />
          <Row label="Order type" value={order.orderType?.replace('_', ' ')} />
          <Row label="Branch"     value={order.branchName} />
        </View>

        {/* Order note — above timeline, visible to all */}
        {customerNote ? (
          <View style={styles.noteBox}>
            <Text style={styles.noteLabel}>Order Note</Text>
            <Text style={styles.noteText}>{customerNote}</Text>
          </View>
        ) : null}

        {/* Timeline */}
        {order.history && order.history.length > 0 ? (
          <View style={styles.section}>
            <SectionLabel>Timeline</SectionLabel>
            <Timeline history={order.history} />
          </View>
        ) : null}

      </ScrollView>

      {/* Footer: Print + Accept */}
      <View style={styles.footer}>
        {/* Print button — always visible; full-width when no Accept button */}
        <Pressable
          style={[styles.printButton, !isPending && styles.printButtonFull, printing && styles.buttonDisabled]}
          onPress={handlePrint}
          disabled={printing}
          android_ripple={{ color: Colors.borderDefault }}>
          {printing ? (
            <ActivityIndicator size="small" color={Colors.brandPrimary} />
          ) : (
            <>
              <PrintIcon />
              <Text style={styles.printButtonText}>Print</Text>
            </>
          )}
        </Pressable>

        {/* Accept button — only for pending orders */}
        {isPending ? (
          <Pressable
            style={[styles.acceptButton, accepting && styles.buttonDisabled]}
            onPress={handleAccept}
            disabled={accepting}>
            {accepting ? (
              <ActivityIndicator size="small" color={Colors.textInverse} />
            ) : (
              <Text style={styles.acceptButtonText}>Accept Order</Text>
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgSurface,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[4],
    backgroundColor: Colors.bgSurface,
  },
  scrollContent: {
    padding: Spacing[4],
    paddingBottom: Spacing[6],
  },

  // Highlighted Order ID block
  orderIdBlock: {
    backgroundColor: Colors.brandSecondary,
    borderRadius: 12,
    paddingVertical: Spacing[4],
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[3],
    alignItems: 'center',
  },
  orderIdLabel: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: Spacing[1],
  },
  orderIdValue: {
    fontSize: Typography.size3xl,
    fontWeight: Typography.weightBold,
    color: Colors.brandAccent,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },

  // Summary card
  summaryCard: {
    backgroundColor: Colors.bgBase,
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.borderDefault,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing[3],
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    flexWrap: 'wrap',
    flex: 1,
  },
  amountBlock: {
    alignItems: 'flex-end',
  },
  totalAmount: {
    fontSize: Typography.size2xl,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
  },
  orderType: {
    fontSize: Typography.sizeXs,
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: 'right',
  },
  timestamps: {
    fontSize: Typography.sizeXs,
    color: Colors.textSecondary,
  },

  // Badges
  badge: {
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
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

  // Sections
  section: {
    backgroundColor: Colors.bgBase,
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.borderDefault,
  },
  sectionLabel: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing[3],
  },

  // Rows
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderDefault,
    gap: Spacing[4],
  },
  rowLabel: {
    fontSize: Typography.sizeXs,
    color: Colors.textSecondary,
    width: 90,
    flexShrink: 0,
  },
  rowValue: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightMedium,
    color: Colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },

  // Customer note
  noteBox: {
    marginTop: Spacing[3],
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 8,
    padding: Spacing[3],
  },
  noteLabel: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: '#b45309',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  noteText: {
    fontSize: Typography.sizeSm,
    color: '#92400e',
    lineHeight: 20,
  },

  // Items
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: Spacing[3],
    gap: Spacing[4],
  },
  itemRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderDefault,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightMedium,
    color: Colors.textPrimary,
  },
  itemQty: {
    fontWeight: Typography.weightNormal,
    color: Colors.textSecondary,
  },
  itemNotes: {
    fontSize: Typography.sizeXs,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
  },
  itemPrice: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightSemibold,
    color: Colors.textPrimary,
    flexShrink: 0,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing[3],
    marginTop: Spacing[1],
    borderTopWidth: 2,
    borderTopColor: Colors.borderDefault,
  },
  totalLabel: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightSemibold,
    color: Colors.textPrimary,
  },
  totalValue: {
    fontSize: Typography.sizeMd,
    fontWeight: Typography.weightBold,
    color: Colors.brandPrimary,
  },

  // Timeline
  timelineEntry: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  timelineLeft: {
    alignItems: 'center',
    width: 9,
  },
  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#d1d5db',
    marginTop: 3,
    flexShrink: 0,
  },
  timelineDotActive: {
    backgroundColor: Colors.brandPrimary,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 20,
    backgroundColor: '#e5e7eb',
    marginTop: 2,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: Spacing[3],
  },
  timelineStatus: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightMedium,
    color: Colors.textPrimary,
  },
  timelineNote: {
    fontSize: Typography.sizeXs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  timelineTime: {
    fontSize: Typography.sizeXs,
    color: Colors.textDisabled,
    marginTop: 2,
  },

  // Footer
  footer: {
    flexDirection: 'row',
    gap: Spacing[3],
    padding: Spacing[4],
    backgroundColor: Colors.bgBase,
    borderTopWidth: 1,
    borderTopColor: Colors.borderDefault,
  },
  printButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    paddingVertical: Spacing[4],
    paddingHorizontal: Spacing[5],
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.borderDefault,
    backgroundColor: Colors.bgBase,
    minWidth: 90,
  },
  printButtonFull: {
    flex: 1,
  },
  printButtonText: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightSemibold,
    color: Colors.textPrimary,
  },
  acceptButton: {
    flex: 1,
    backgroundColor: Colors.brandPrimary,
    borderRadius: 10,
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  acceptButtonText: {
    color: Colors.textInverse,
    fontSize: Typography.sizeMd,
    fontWeight: Typography.weightSemibold,
  },

  // Print icon (drawn with Views)
  printIcon: {
    width: 18,
    height: 16,
    alignItems: 'center',
  },
  printIconPaperTop: {
    width: 10,
    height: 4,
    backgroundColor: Colors.textSecondary,
    borderTopLeftRadius: 1,
    borderTopRightRadius: 1,
  },
  printIconBody: {
    width: 18,
    height: 7,
    backgroundColor: Colors.textSecondary,
    borderRadius: 2,
    marginVertical: 1,
  },
  printIconPaperBottom: {
    width: 10,
    height: 4,
    backgroundColor: Colors.textSecondary,
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 1,
  },

  // Error/back
  errorText: {
    fontSize: Typography.sizeSm,
    color: Colors.textSecondary,
    marginBottom: Spacing[4],
  },
  backButton: {
    paddingHorizontal: Spacing[6],
    paddingVertical: Spacing[3],
    borderRadius: 8,
    backgroundColor: Colors.brandPrimary,
  },
  backButtonText: {
    color: Colors.textInverse,
    fontWeight: Typography.weightSemibold,
  },
});
