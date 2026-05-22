import { StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';
import { Spacing } from '../../constants/spacing';
import { Typography } from '../../constants/typography';

export const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: Colors.bgBase,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 384,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[8],
  },
  card: {
    backgroundColor: Colors.bgBase,
    borderRadius: 16,
    paddingHorizontal: Spacing[8],
    paddingVertical: Spacing[10],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 8,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Spacing[8],
  },
  logo: {
    width: 160,
    height: 80,
  },
  heading: {
    fontSize: Typography.sizeXl,
    fontWeight: Typography.weightSemibold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing[1],
  },
  subheading: {
    fontSize: Typography.sizeSm,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing[6],
  },
  fieldGroup: {
    marginBottom: Spacing[4],
  },
  fieldLabel: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightMedium,
    color: Colors.textPrimary,
    marginBottom: Spacing[1],
  },
  inputWrapper: {
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    borderRadius: 8,
    paddingHorizontal: Spacing[3],
    backgroundColor: Colors.bgBase,
  },
  inputWrapperFocused: {
    borderColor: Colors.borderFocus,
    shadowColor: Colors.brandPrimary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  input: {
    height: 44,
    fontSize: Typography.sizeSm,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  errorBox: {
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    paddingHorizontal: Spacing[3],
    paddingVertical: 10,
    marginBottom: Spacing[4],
  },
  errorText: {
    fontSize: Typography.sizeSm,
    color: Colors.statusCancelled,
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: Colors.brandPrimary,
    borderRadius: 8,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing[1],
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: Colors.textInverse,
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightSemibold,
  },
});
