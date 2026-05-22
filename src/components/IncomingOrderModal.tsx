import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import Sound from 'react-native-sound';
import { acceptOrder } from '../lib/api/orders';
import { useAlertStore } from '../store/alert.store';
import { useOrderQueueStore } from '../store/order-queue.store';
import { Colors } from '../constants/colors';
import { Spacing } from '../constants/spacing';
import { Typography } from '../constants/typography';
import type { Order, OrderSource, OrderType } from '../types/order';

// Android: add alarm.mp3 to android/app/src/main/res/raw/
Sound.setCategory('Playback');

const VIBRATION_PATTERN = [0, 600, 400, 600, 400, 600];

const SOURCE_LABELS: Record<OrderSource, string> = {
  WEBSITE:    'Website',
  FOODPANDA:  'Foodpanda',
  PATHAO:     'Pathao',
  FOODIE:     'Foodie',
  CHILLI_POS: 'Chilli POS',
};

const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  DELIVERY: '🛵 Delivery',
  PICKUP:   '🏃 Pickup',
  DINE_IN:  '🍽 Dine In',
};

function formatBDT(amount: number): string {
  return `৳${Number(amount).toLocaleString('en-IN')}`;
}

interface ModalContentProps {
  order: Order;
  onDismiss: () => void;
}

function ModalContent({ order, onDismiss }: ModalContentProps) {
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const soundRef = useRef<Sound | null>(null);

  // Pulsing bell animation
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  // Alarm sound + vibration
  useEffect(() => {
    Vibration.vibrate(VIBRATION_PATTERN, true);

    soundRef.current = new Sound('alarm.mp3', Sound.MAIN_BUNDLE, (err) => {
      if (err) {
        console.warn('[IncomingOrderModal] Sound load error:', err);
        return;
      }
      soundRef.current?.setNumberOfLoops(-1);
      soundRef.current?.setVolume(1);
      soundRef.current?.play((success) => {
        if (!success) console.warn('[IncomingOrderModal] Sound playback failed');
      });
    });

    return () => {
      Vibration.cancel();
      soundRef.current?.stop();
      soundRef.current?.release();
      soundRef.current = null;
    };
  }, []);

  const handleAccept = useCallback(async () => {
    if (accepting) return;
    setError(null);
    setAccepting(true);
    try {
      await acceptOrder(order.id);
      useOrderQueueStore.getState().updateOrderStatus(order.id, 'ACCEPTED', {
        acceptedAt: new Date().toISOString(),
      });
      onDismiss();
    } catch {
      setError('Could not accept — check connection and try again.');
      setAccepting(false);
    }
  }, [accepting, order.id, onDismiss]);

  const totalItems = order.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>

        {/* Alert header */}
        <View style={styles.header}>
          <Animated.Text style={[styles.bell, { transform: [{ scale: pulseAnim }] }]}>
            🔔
          </Animated.Text>
          <Text style={styles.headerTitle}>New Order!</Text>
          <View style={styles.orderTypeBadge}>
            <Text style={styles.orderTypeBadgeText}>{ORDER_TYPE_LABELS[order.orderType]}</Text>
          </View>
        </View>

        {/* Source + branch */}
        <View style={styles.metaRow}>
          <View style={styles.sourceBadge}>
            <Text style={styles.sourceBadgeText}>{SOURCE_LABELS[order.source]}</Text>
          </View>
          {order.branchName ? (
            <Text style={styles.branchText} numberOfLines={1}>📍 {order.branchName}</Text>
          ) : null}
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>

          {/* Customer */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Customer</Text>
            <Text style={styles.customerName}>{order.customer.name}</Text>
            {order.customer.phone ? (
              <Text style={styles.customerMeta}>{order.customer.phone}</Text>
            ) : null}
            {order.customer.address ? (
              <Text style={styles.customerMeta} numberOfLines={2}>{order.customer.address}</Text>
            ) : null}
            {(order.customer.notes || order.customer.note || (order.rawPayload?.note as string | undefined)) ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteLabel}>Note</Text>
                <Text style={styles.noteText}>
                  {order.customer.notes || order.customer.note || (order.rawPayload?.note as string)}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Items */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{totalItems} item{totalItems !== 1 ? 's' : ''}</Text>
            {order.items.map((item, idx) => (
              <View key={idx} style={styles.itemRow}>
                <View style={styles.itemQtyBadge}>
                  <Text style={styles.itemQtyText}>{item.quantity}×</Text>
                </View>
                <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.itemPrice}>{formatBDT(item.price * item.quantity)}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Divider + total */}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalAmount}>{formatBDT(order.totalAmount)}</Text>
        </View>

        {/* Error */}
        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}

        {/* Accept button */}
        <Pressable
          style={[styles.acceptBtn, accepting && styles.acceptBtnBusy]}
          onPress={handleAccept}
          disabled={accepting}
          android_ripple={{ color: Colors.brandActive }}>
          {accepting ? (
            <ActivityIndicator color={Colors.textInverse} size="small" />
          ) : (
            <Text style={styles.acceptBtnText}>Accept Order</Text>
          )}
        </Pressable>

      </View>
    </View>
  );
}

// Rendered at app-shell level — shows whenever alertOrder is set
export function IncomingOrderAlert() {
  const alertOrder = useAlertStore((s) => s.alertOrder);
  const clearAlert = useAlertStore((s) => s.clearAlert);

  return (
    <Modal
      visible={alertOrder !== null}
      transparent
      animationType="fade"
      statusBarTranslucent>
      {alertOrder ? (
        <ModalContent
          order={alertOrder}
          onDismiss={() => clearAlert(alertOrder.id)}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[4],
  },

  card: {
    width: '100%',
    maxHeight: '88%',
    backgroundColor: Colors.bgBase,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
  },

  // Header
  header: {
    backgroundColor: Colors.brandPrimary,
    paddingVertical: Spacing[5],
    paddingHorizontal: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  bell: {
    fontSize: 28,
  },
  headerTitle: {
    flex: 1,
    fontSize: Typography.sizeXl,
    fontWeight: Typography.weightBold,
    color: Colors.textInverse,
    letterSpacing: 0.3,
  },
  orderTypeBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1],
    borderRadius: 20,
  },
  orderTypeBadgeText: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightSemibold,
    color: Colors.textInverse,
  },

  // Meta row
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderDefault,
    backgroundColor: Colors.bgSurface,
  },
  sourceBadge: {
    backgroundColor: Colors.brandLight,
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
    borderRadius: 6,
  },
  sourceBadgeText: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: Colors.brandPrimary,
  },
  branchText: {
    flex: 1,
    fontSize: Typography.sizeSm,
    color: Colors.textSecondary,
  },

  // Scroll area
  scrollArea: {
    maxHeight: 280,
  },
  scrollContent: {
    paddingBottom: Spacing[2],
  },

  // Sections
  section: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[4],
    paddingBottom: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderDefault,
  },
  sectionLabel: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing[2],
  },

  // Customer
  customerName: {
    fontSize: Typography.sizeMd,
    fontWeight: Typography.weightSemibold,
    color: Colors.textPrimary,
  },
  customerMeta: {
    fontSize: Typography.sizeSm,
    color: Colors.textSecondary,
    marginTop: 3,
  },

  // Customer note
  noteBox: {
    marginTop: Spacing[2],
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 6,
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[1],
  },
  noteLabel: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: '#b45309',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  noteText: {
    fontSize: Typography.sizeSm,
    color: '#92400e',
    marginTop: 2,
  },

  // Items
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    marginBottom: Spacing[2],
  },
  itemQtyBadge: {
    width: 30,
    height: 22,
    borderRadius: 4,
    backgroundColor: Colors.brandLight,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  itemQtyText: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightBold,
    color: Colors.brandPrimary,
  },
  itemName: {
    flex: 1,
    fontSize: Typography.sizeSm,
    color: Colors.textPrimary,
  },
  itemPrice: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightSemibold,
    color: Colors.textPrimary,
    flexShrink: 0,
  },

  // Total
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[4],
    borderTopWidth: 2,
    borderTopColor: Colors.borderDefault,
  },
  totalLabel: {
    fontSize: Typography.sizeMd,
    fontWeight: Typography.weightSemibold,
    color: Colors.textSecondary,
  },
  totalAmount: {
    fontSize: Typography.sizeXl,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
  },

  // Error
  errorText: {
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[2],
    fontSize: Typography.sizeSm,
    color: Colors.statusCancelled,
    textAlign: 'center',
  },

  // Accept button
  acceptBtn: {
    margin: Spacing[4],
    marginTop: 0,
    backgroundColor: Colors.brandPrimary,
    borderRadius: 14,
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: Colors.brandPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  acceptBtnBusy: {
    opacity: 0.75,
  },
  acceptBtnText: {
    fontSize: Typography.sizeLg,
    fontWeight: Typography.weightBold,
    color: Colors.textInverse,
    letterSpacing: 0.5,
  },
});
