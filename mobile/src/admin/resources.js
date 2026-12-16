import { Linking } from 'react-native';
import { api, errorMessage } from '../lib/api';
import { assetUrl } from '../lib/config';
import { fmtDate, fmtDateTime, inr, METHOD_LABEL } from '../lib/format';
import { feeInvoiceHtml, sharePdf } from '../lib/pdf';
import { LEVEL_TONE } from '../lib/theme';
import BookingDetailSheet from './BookingDetailSheet';

// Admin modules. Fields match the website admin forms exactly, so both apps write the same data.
const PLAN_OPTIONS = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'];
const cnt = (s, k) => s.byStatus?.[k]?.count || 0;
const amt = (s, k) => s.byStatus?.[k]?.amount || 0;
const d = (v) => (v ? fmtDate(v) : '—');

export const RESOURCES = {
  users: {
    title: 'Members', entity: 'Member', path: '/users', icon: 'people', statsKey: 'users',
    subtitle: 'Gym members, plans and membership status',
    metrics: [
      { label: 'Members', sub: 'Total Members', icon: 'people', color: 'blue', value: (s) => s.total },
      { label: 'Active', sub: 'Active Memberships', icon: 'person-add', color: 'emerald', value: (s) => cnt(s, 'active'), percent: (s, pct) => pct(cnt(s, 'active')) },
      { label: 'Expired', sub: 'Expired / Inactive', icon: 'person-remove', color: 'amber', value: (s) => cnt(s, 'expired') + cnt(s, 'inactive'), percent: (s, pct) => pct(cnt(s, 'expired') + cnt(s, 'inactive')) },
    ],
    card: (r) => ({
      avatar: r.name, avatarTone: 'violet', title: r.name, subtitle: [r.phone, r.email].filter(Boolean).join(' · '),
      badges: [{ label: r.plan || 'Monthly', tone: 'info' }, { label: r.status || 'active', status: r.status || 'active' }],
      lines: [['barbell-outline', `Trainer: ${r.trainer_name || 'Unassigned'}`], ['calendar-outline', `Joined ${d(r.join_date)}${r.dob ? ` · Birthday ${fmtDate(r.dob, { day: 'numeric', month: 'short' })}` : ''}`]],
    }),
    actions: (r) => (r.phone ? [{ label: 'Call', icon: 'call', tone: 'sky', onPress: () => Linking.openURL(`tel:${r.phone}`) }] : []),
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'phone', label: 'Phone', type: 'tel', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'dob', label: 'Date of Birth', type: 'date' },
      { name: 'plan', label: 'Plan', type: 'select', options: PLAN_OPTIONS, default: 'Monthly', required: true },
      { name: 'trainer_id', label: 'Trainer', type: 'select', options: 'trainers' },
      { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'expired'], default: 'active', required: true },
      { name: 'join_date', label: 'Join Date', type: 'date' },
      { name: 'address', label: 'Address', type: 'textarea' },
    ],
    exportColumns: [
      { label: 'Name', value: (r) => r.name }, { label: 'Phone', value: (r) => r.phone }, { label: 'Email', value: (r) => r.email || '' },
      { label: 'Plan', value: (r) => r.plan }, { label: 'Trainer', value: (r) => r.trainer_name || '' }, { label: 'Status', value: (r) => r.status },
      { label: 'Joined', value: (r) => d(r.join_date) },
    ],
  },

  trainers: {
    title: 'Trainers', entity: 'Trainer', path: '/trainers', icon: 'barbell', statsKey: 'trainers',
    subtitle: 'Trainers, specializations and status',
    metrics: [
      { label: 'Trainers', sub: 'Total Trainers', icon: 'barbell', color: 'blue', value: (s) => s.total },
      { label: 'Active', sub: 'Currently Coaching', icon: 'checkmark-circle', color: 'emerald', value: (s) => cnt(s, 'active'), percent: (s, pct) => pct(cnt(s, 'active')) },
      { label: 'Inactive', sub: 'On Leave / Left', icon: 'pause-circle', color: 'amber', value: (s) => cnt(s, 'inactive'), percent: (s, pct) => pct(cnt(s, 'inactive')) },
    ],
    card: (r) => ({
      avatar: r.name, title: r.name, subtitle: [r.phone, r.email].filter(Boolean).join(' · '),
      amount: r.salary ? inr(r.salary) : null,
      badges: [r.specialization && { label: r.specialization, tone: 'info' }, { label: r.status || 'active', tone: r.status === 'inactive' ? 'danger' : 'success' }],
      lines: [['ribbon-outline', `${r.experience ? `${r.experience} yrs experience` : 'Experience —'} · Joined ${d(r.joined_date)}`]],
    }),
    actions: (r) => (r.phone ? [{ label: 'Call', icon: 'call', tone: 'sky', onPress: () => Linking.openURL(`tel:${r.phone}`) }] : []),
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'specialization', label: 'Specialization' },
      { name: 'experience', label: 'Experience (years)', type: 'number' },
      { name: 'salary', label: 'Salary (₹)', type: 'number' },
      { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive'], default: 'active', required: true },
      { name: 'joined_date', label: 'Joined Date', type: 'date' },
    ],
    exportColumns: [
      { label: 'Name', value: (r) => r.name }, { label: 'Specialization', value: (r) => r.specialization || '' }, { label: 'Phone', value: (r) => r.phone || '' },
      { label: 'Experience', value: (r) => (r.experience ? `${r.experience} yrs` : '') }, { label: 'Salary', value: (r) => (r.salary ? inr(r.salary) : '') },
      { label: 'Status', value: (r) => r.status }, { label: 'Joined', value: (r) => d(r.joined_date) },
    ],
  },

  fees: {
    title: 'Fee Records', entity: 'Fee', path: '/fees', icon: 'card', statsKey: 'fees',
    subtitle: 'Member fee payments, dues and collections',
    recordLabel: (r) => `${r.member_name} – ${inr(r.amount)}`,
    metrics: [
      { label: 'Collected', sub: 'Total Paid', icon: 'wallet', color: 'emerald', value: (s) => amt(s, 'paid'), format: inr, percent: (s) => (s.amount ? (amt(s, 'paid') / s.amount) * 100 : 0) },
      { label: 'Pending', sub: 'Awaiting Payment', icon: 'card', color: 'blue', value: (s) => amt(s, 'pending'), format: inr, percent: (s) => (s.amount ? (amt(s, 'pending') / s.amount) * 100 : 0) },
      { label: 'Overdue', sub: 'Fee Records Overdue', icon: 'alert-circle', color: 'rose', value: (s) => cnt(s, 'overdue'), percent: (s, pct) => pct(cnt(s, 'overdue')) },
    ],
    card: (r) => ({
      avatar: r.member_name, title: r.member_name, amount: inr(r.amount),
      badges: [r.plan && { label: r.plan, tone: 'info' }, { label: r.status || 'pending', status: r.status || 'pending' }, r.payment_mode && { label: r.payment_mode, tone: 'neutral' }],
      lines: [['calendar-outline', `Paid ${d(r.paid_date)} · Due ${d(r.due_date)}`]],
    }),
    actions: (r, { toast }) => [{
      label: 'Invoice', icon: 'document-text-outline', tone: 'violet',
      onPress: async () => {
        try {
          const { data } = await api.get(`/fees/${r.id}/invoice`);
          await sharePdf(feeInvoiceHtml(data), `Invoice ${data.invoice_no}`);
        } catch (err) { toast.error(errorMessage(err, 'Could not create the invoice')); }
      },
    }],
    fields: [
      { name: 'member_id', label: 'Member', type: 'select', options: 'members', required: true },
      { name: 'plan', label: 'Plan', type: 'select', options: PLAN_OPTIONS },
      { name: 'amount', label: 'Amount (₹)', type: 'number', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['paid', 'pending', 'overdue'], default: 'pending', required: true },
      { name: 'paid_date', label: 'Paid On', type: 'date' },
      { name: 'due_date', label: 'Due Date', type: 'date' },
      { name: 'payment_mode', label: 'Payment Mode', type: 'select', options: ['Cash', 'UPI', 'Card', 'NetBanking'], default: 'Cash', required: true },
      { name: 'receipt_no', label: 'Receipt No.' },
    ],
    exportColumns: [
      { label: 'Member', value: (r) => r.member_name }, { label: 'Plan', value: (r) => r.plan || '' }, { label: 'Amount', value: (r) => inr(r.amount) },
      { label: 'Paid On', value: (r) => d(r.paid_date) }, { label: 'Due Date', value: (r) => d(r.due_date) }, { label: 'Status', value: (r) => r.status },
      { label: 'Mode', value: (r) => r.payment_mode || '' },
    ],
  },

  orders: {
    title: 'Orders', entity: 'Order', path: '/orders', icon: 'bag-handle', statsKey: 'orders',
    subtitle: 'Supplement and merchandise orders',
    recordLabel: (r) => `Order #${r.id} – ${r.product_name}`,
    metrics: [
      { label: 'Orders', sub: 'Total Orders', icon: 'bag-handle', color: 'blue', value: (s) => s.total },
      { label: 'Delivered', sub: 'Completed Orders', icon: 'checkmark-done', color: 'emerald', value: (s) => cnt(s, 'delivered'), percent: (s, pct) => pct(cnt(s, 'delivered')) },
      { label: 'In Progress', sub: 'Pending / Processing', icon: 'timer', color: 'amber', value: (s) => cnt(s, 'pending') + cnt(s, 'processing'), percent: (s, pct) => pct(cnt(s, 'pending') + cnt(s, 'processing')) },
    ],
    card: (r) => ({
      title: `#${String(r.id).padStart(4, '0')} · ${r.product_name}`, subtitle: r.customer_name, amount: inr(r.amount),
      badges: [{ label: r.status || 'pending', status: r.status || 'pending' }, { label: `Qty ${r.quantity}`, tone: 'neutral' }],
      lines: [['calendar-outline', d(r.order_date)]],
    }),
    fields: [
      { name: 'member_id', label: 'Customer', type: 'select', options: 'members', required: true },
      { name: 'product_name', label: 'Product', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', default: 1, required: true },
      { name: 'amount', label: 'Amount (₹)', type: 'number', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['pending', 'processing', 'delivered', 'cancelled'], default: 'pending', required: true },
      { name: 'order_date', label: 'Order Date', type: 'date' },
    ],
    exportColumns: [
      { label: 'Order #', value: (r) => `#${String(r.id).padStart(4, '0')}` }, { label: 'Customer', value: (r) => r.customer_name }, { label: 'Product', value: (r) => r.product_name },
      { label: 'Qty', value: (r) => r.quantity }, { label: 'Amount', value: (r) => inr(r.amount) }, { label: 'Status', value: (r) => r.status }, { label: 'Date', value: (r) => d(r.order_date) },
    ],
  },

  contacts: {
    title: 'Contact Messages', entity: 'Contact', path: '/contacts', createPath: '/contacts/admin', icon: 'chatbox-ellipses', statsKey: 'contacts',
    subtitle: 'Messages from the website and app contact form', searchable: false,
    metrics: [
      { label: 'Messages', sub: 'Total Received', icon: 'chatbox-ellipses', color: 'blue', value: (s) => s.total },
      { label: 'Unread', sub: 'Needs Attention', icon: 'mail-unread', color: 'amber', value: (s) => cnt(s, 'unread'), percent: (s, pct) => pct(cnt(s, 'unread')) },
      { label: 'Replied', sub: 'Responded To', icon: 'mail-open', color: 'emerald', value: (s) => cnt(s, 'replied'), percent: (s, pct) => pct(cnt(s, 'replied')) },
    ],
    card: (r) => ({
      avatar: r.name, avatarTone: 'cyan', title: r.subject || r.name, subtitle: `${r.name}${r.phone ? ` · ${r.phone}` : ''}${r.email ? ` · ${r.email}` : ''}`,
      badges: [{ label: r.status || 'unread', status: r.status || 'unread' }],
      lines: [['chatbubble-outline', r.message || '—'], ['time-outline', fmtDateTime(r.created_at)]],
    }),
    actions: (r) => [
      r.phone && { label: 'Call', icon: 'call', tone: 'sky', onPress: () => Linking.openURL(`tel:${r.phone}`) },
      r.email && { label: 'Email', icon: 'mail', tone: 'emerald', onPress: () => Linking.openURL(`mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.subject || 'Your message'}`)}`) },
    ].filter(Boolean),
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'subject', label: 'Subject' },
      { name: 'status', label: 'Status', type: 'select', options: ['unread', 'read', 'replied'], default: 'unread', required: true },
      { name: 'message', label: 'Message', type: 'textarea', required: true },
    ],
    exportColumns: [
      { label: 'Name', value: (r) => r.name }, { label: 'Email', value: (r) => r.email || '' }, { label: 'Phone', value: (r) => r.phone || '' },
      { label: 'Subject', value: (r) => r.subject || '' }, { label: 'Message', value: (r) => r.message || '' }, { label: 'Status', value: (r) => r.status },
      { label: 'Received', value: (r) => d(r.created_at) },
    ],
  },

  enquiries: {
    title: 'Enquiries', entity: 'Enquiry', path: '/enquiries', createPath: '/enquiries/admin', icon: 'help-buoy', statsKey: 'enquiries',
    subtitle: 'Leads and membership enquiries', searchable: false,
    metrics: [
      { label: 'Enquiries', sub: 'Total Leads', icon: 'help-buoy', color: 'blue', value: (s) => s.total },
      { label: 'New', sub: 'Awaiting Follow-up', icon: 'sparkles', color: 'amber', value: (s) => cnt(s, 'new'), percent: (s, pct) => pct(cnt(s, 'new')) },
      { label: 'Converted', sub: 'Joined the Gym', icon: 'checkmark-done-circle', color: 'emerald', value: (s) => cnt(s, 'converted'), percent: (s, pct) => pct(cnt(s, 'converted')) },
    ],
    card: (r) => ({
      avatar: r.name, avatarTone: 'emerald', title: r.name, subtitle: [r.phone, r.email].filter(Boolean).join(' · '),
      badges: [{ label: r.status || 'new', status: r.status || 'new' }, r.interest && { label: r.interest, tone: 'info' }, r.plan && { label: r.plan, tone: 'neutral' }, { label: r.source || 'Website', tone: 'violet' }],
      lines: [r.message && ['chatbubble-outline', r.message], ['time-outline', fmtDateTime(r.created_at)]],
    }),
    actions: (r) => (r.phone ? [{ label: 'Call', icon: 'call', tone: 'sky', onPress: () => Linking.openURL(`tel:${r.phone}`) }] : []),
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'interest', label: 'Interest' },
      { name: 'plan', label: 'Plan', type: 'select', options: PLAN_OPTIONS },
      { name: 'source', label: 'Source', type: 'select', options: ['Website', 'Mobile App', 'Walk-in', 'Phone', 'Instagram', 'Facebook', 'Referral'], default: 'Walk-in' },
      { name: 'status', label: 'Status', type: 'select', options: ['new', 'contacted', 'converted', 'closed'], default: 'new', required: true },
      { name: 'message', label: 'Message', type: 'textarea' },
    ],
    exportColumns: [
      { label: 'Name', value: (r) => r.name }, { label: 'Phone', value: (r) => r.phone || '' }, { label: 'Email', value: (r) => r.email || '' },
      { label: 'Interest', value: (r) => r.interest || '' }, { label: 'Plan', value: (r) => r.plan || '' }, { label: 'Source', value: (r) => r.source || '' },
      { label: 'Status', value: (r) => r.status }, { label: 'Date', value: (r) => d(r.created_at) },
    ],
  },

  classes: {
    title: 'Class Master', entity: 'Class', path: '/classes', icon: 'calendar', statsKey: 'classes',
    subtitle: 'Bookable classes: price, schedule, seats and trainer',
    metrics: [
      { label: 'Classes', sub: 'Total Classes', icon: 'barbell', color: 'blue', value: (s) => s.total },
      { label: 'Bookable', sub: 'Active on Website', icon: 'checkmark-circle', color: 'emerald', value: (s) => cnt(s, 'active'), percent: (s, pct) => pct(cnt(s, 'active')) },
      { label: 'Hidden', sub: 'Inactive Classes', icon: 'eye-off', color: 'amber', value: (s) => cnt(s, 'inactive'), percent: (s, pct) => pct(cnt(s, 'inactive')) },
    ],
    card: (r) => ({
      title: r.name, subtitle: r.slug, amount: inr(r.price),
      badges: [r.category && { label: r.category, tone: 'info' }, { label: r.level, tone: LEVEL_TONE[r.level] || 'neutral' }, { label: r.status, tone: r.status === 'inactive' ? 'danger' : 'success' }],
      lines: [
        ['calendar-outline', String(r.days).split(',').join(' · ')],
        ['time-outline', `${String(r.time_slots).split(',').join(' / ')} · ${r.duration_min || 60} min`],
        ['people-outline', `${r.capacity} seats · ${r.trainer_name || 'No trainer'}`],
      ],
    }),
    fields: [
      { name: 'name', label: 'Class name', required: true },
      { name: 'slug', label: 'URL slug (e.g. yoga)', required: true },
      { name: 'category', label: 'Category', type: 'select', options: ['Strength', 'Cardio', 'Yoga', 'CrossFit', 'Core', 'Group'] },
      { name: 'level', label: 'Level', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced', 'All Levels'], default: 'All Levels', required: true },
      { name: 'price', label: 'Price per person (₹)', type: 'number', required: true },
      { name: 'capacity', label: 'Seats per session', type: 'number', default: 20, required: true },
      { name: 'days', label: 'Days (comma separated: Mon,Wed,Fri)', required: true, default: 'Mon,Wed,Fri' },
      { name: 'time_slots', label: 'Times (comma separated: 6:00 AM,6:30 PM)', required: true, default: '6:00 AM' },
      { name: 'duration_min', label: 'Duration (minutes)', type: 'number', default: 60 },
      { name: 'trainer_id', label: 'Trainer', type: 'select', options: 'trainers' },
      { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive'], default: 'active', required: true },
      { name: 'description', label: 'Short description', type: 'textarea' },
    ],
    exportColumns: [
      { label: 'Class', value: (r) => r.name }, { label: 'Category', value: (r) => r.category || '' }, { label: 'Level', value: (r) => r.level },
      { label: 'Price', value: (r) => inr(r.price) }, { label: 'Days', value: (r) => r.days }, { label: 'Times', value: (r) => r.time_slots },
      { label: 'Seats', value: (r) => r.capacity }, { label: 'Trainer', value: (r) => r.trainer_name || '' }, { label: 'Status', value: (r) => r.status },
    ],
  },

  banners: {
    title: 'Banners', entity: 'Banner', path: '/banners', icon: 'images', statsKey: 'banners',
    subtitle: 'Home page hero slides', recordLabel: (r) => r.title,
    metrics: [
      { label: 'Banners', sub: 'Total Banners', icon: 'images', color: 'blue', value: (s) => s.total },
      { label: 'Live', sub: 'Showing on Home', icon: 'eye', color: 'emerald', value: (s) => cnt(s, 'active'), percent: (s, pct) => pct(cnt(s, 'active')) },
      { label: 'Hidden', sub: 'Not Shown', icon: 'eye-off', color: 'amber', value: (s) => cnt(s, 'inactive'), percent: (s, pct) => pct(cnt(s, 'inactive')) },
    ],
    card: (r) => ({
      title: `${r.title}${r.highlight ? ` ${r.highlight}` : ''}`, subtitle: r.subtitle,
      badges: [{ label: r.status === 'inactive' ? 'hidden' : 'live', status: r.status === 'inactive' ? 'hidden' : 'live' }, r.tag && { label: r.tag, tone: 'info' }, { label: `Order ${r.sort_order}`, tone: 'neutral' }],
      lines: [r.button_text && ['link-outline', `${r.button_text} → ${r.button_link}`], ['image-outline', assetUrl(r.image_url)]],
    }),
    fields: [
      { name: 'image_url', label: 'Background image', type: 'image', uploadPath: '/banners/upload', required: true },
      { name: 'title', label: 'Heading', required: true, hint: 'First line, e.g. "Forge your"' },
      { name: 'highlight', label: 'Highlighted text', hint: 'Second line in gradient colour, e.g. "best self"' },
      { name: 'tag', label: 'Small tag above heading', hint: 'e.g. "No joining fee"' },
      { name: 'sort_order', label: 'Display order', type: 'number', default: 1, hint: 'Lower numbers show first' },
      { name: 'subtitle', label: 'Description', type: 'textarea' },
      { name: 'button_text', label: 'Button text', hint: 'Leave empty for no button' },
      { name: 'button_link', label: 'Button link', hint: 'A site page like /book or /#plans, or a full https:// link' },
      { name: 'status', label: 'Status', type: 'select', options: [{ value: 'active', label: 'Live on website' }, { value: 'inactive', label: 'Hidden' }], default: 'active', required: true },
    ],
    exportColumns: [
      { label: 'Heading', value: (r) => `${r.title} ${r.highlight || ''}` }, { label: 'Tag', value: (r) => r.tag || '' },
      { label: 'Button', value: (r) => (r.button_text ? `${r.button_text} (${r.button_link})` : '') }, { label: 'Order', value: (r) => r.sort_order },
      { label: 'Status', value: (r) => (r.status === 'inactive' ? 'hidden' : 'live') },
    ],
  },

  bookings: {
    title: 'Class Bookings', entity: 'Booking', path: '/bookings', icon: 'calendar-number', statsKey: 'bookings',
    subtitle: 'Online class bookings and membership purchases', allowCreate: false,
    recordLabel: (r) => `Booking ${r.booking_no}`,
    metrics: [
      { label: 'Bookings', sub: 'Total Bookings', icon: 'calendar-number', color: 'blue', value: (s) => s.total },
      { label: 'Revenue', sub: 'Paid Online', icon: 'wallet', color: 'emerald', value: (s) => amt(s, 'paid'), format: inr, percent: (s, pct) => pct(cnt(s, 'paid')) },
      { label: 'Unpaid', sub: 'Pending / Failed', icon: 'alert-circle', color: 'amber', value: (s) => cnt(s, 'pending') + cnt(s, 'failed'), percent: (s, pct) => pct(cnt(s, 'pending') + cnt(s, 'failed')) },
    ],
    card: (r) => ({
      title: r.booking_no, subtitle: `${r.customer_name} · ${r.customer_phone}`, amount: inr(r.total),
      badges: [{ label: r.status, status: r.status }, r.payment_method && { label: METHOD_LABEL[r.payment_method] || r.payment_method, tone: 'neutral' }, r.gateway === 'dummy' && { label: 'Demo', tone: 'warn' }],
      lines: [['list-outline', r.items_summary || '—'], ['time-outline', fmtDateTime(r.created_at)]],
    }),
    onPress: (r, { openDetail }) => openDetail(r),
    actions: (r, { openDetail }) => [{ label: 'View', icon: 'eye-outline', tone: 'sky', onPress: () => openDetail(r) }],
    Detail: BookingDetailSheet,
    fields: [
      { name: 'status', label: 'Status', type: 'select', options: ['pending', 'paid', 'failed', 'cancelled', 'refunded'], required: true },
      { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
    exportColumns: [
      { label: 'Booking #', value: (r) => r.booking_no }, { label: 'Customer', value: (r) => r.customer_name }, { label: 'Phone', value: (r) => r.customer_phone },
      { label: 'Items', value: (r) => r.items_summary || '' }, { label: 'Total', value: (r) => inr(r.total) }, { label: 'Status', value: (r) => r.status },
      { label: 'Method', value: (r) => METHOD_LABEL[r.payment_method] || r.payment_method || '' }, { label: 'Booked', value: (r) => fmtDateTime(r.created_at) },
    ],
  },
};
