export type Lang = 'en' | 'uz' | 'ru';

export type NavTab =
  | 'dashboard'
  | 'orders'
  | 'order_detail'
  | 'crm'
  | 'calendar'
  | 'products'
  | 'workforce'
  | 'cash'
  | 'advisor'
  | 'exchange';

export interface Factory {
  id: number;
  name: string;
  region: string;
  latitude: number;
  longitude: number;
  machines: { type: string; count: number }[];
  fabrics_handled: string[];
  monthly_capacity: number;
  certifications: string[];
  hourly_labor_rate: number;
  daily_crew_hours: number;
  profile_notes: string;
  is_primary: boolean;
}

export interface Client {
  id: number;
  factory: number;
  name: string;
  country: string;
  city: string;
  contact: string;
  email: string;
  phone: string;
  company_tier: 'vip' | 'enterprise' | 'growth' | 'prospect';
  payment_terms_days: number;
  annual_volume_usd: number;
  latitude: number;
  longitude: number;
  avatar_color: string;
  notes_html: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  name_uz: string;
  category: string;
  unit: string;
  default_material_type: string;
  material_per_unit: number;
  estimated_material_unit_cost: number;
  target_export_price: number;
  gsm: number;
  moq: number;
  lead_time_days: number;
  rich_description: string;
  gallery: string[];
  specs: Record<string, string>;
}

export interface Material {
  id: number;
  factory: number;
  type: string;
  color: string;
  grade: string;
  qty: number;
  unit: string;
  cost_per_unit: number;
  location: string;
}

export interface Worker {
  id: number;
  factory: number;
  name: string;
  skill: string;
  shift: 'day' | 'evening' | 'flexible';
  available_hours_per_week: number;
}

export interface Payment {
  id: number;
  order: number;
  order_number?: string;
  client_name?: string;
  amount: number;
  label: string;
  due_date: string;
  paid_date: string | null;
}

export interface OrderStage {
  id: number;
  order: number;
  name: string;
  name_uz: string;
  sequence: number;
  required_skill: string;
  standard_hours_per_100_units: number;
  planned_start: string;
  planned_end: string;
  actual_start: string | null;
  actual_end: string | null;
  progress_pct: number;
  status: 'pending' | 'active' | 'done' | 'blocked';
  blocked_reason: string;
}

export interface MaterialShortage {
  has_shortage: boolean;
  required_qty: number;
  in_stock_qty: number;
  shortage_qty: number;
  unit: string;
  material_type: string;
  color: string;
}

export interface OrderRiskInfo {
  order_id: number;
  order_number: string;
  client_name: string;
  product_name: string;
  product_name_uz: string;
  qty: number;
  unit: string;
  status: string;
  risk_level: 'high' | 'medium' | 'low';
  remaining_hours: number;
  adjusted_hours: number;
  slip_factor: number;
  working_days_needed: number;
  projected_finish: string;
  deadline: string;
  deadline_date: string;
  buffer_hours: number;
  buffer_days: number;
  blocked_stages: {
    stage_id: number;
    stage_name: string;
    stage_name_uz: string;
    required_skill: string;
    reason: string;
  }[];
  active_stage: string;
  material_shortage: MaterialShortage;
  ai?: {
    cause_en: string;
    cause_uz: string;
    cause_ru?: string;
    actions_en: string[];
    actions_uz: string[];
    actions_ru?: string[];
  };
}

export interface Order {
  id: number;
  factory: number;
  order_number: string;
  client: number;
  client_name: string;
  client_country: string;
  product: number;
  product_name: string;
  product_name_uz: string;
  product_category: string;
  unit: string;
  qty: number;
  unit_price: number;
  currency: string;
  order_date: string;
  deadline: string;
  status: 'new' | 'in_production' | 'shipped' | 'delivered' | 'cancelled';
  required_material_type: string;
  required_material_color: string;
  required_material_qty: number;
  notes: string;
  stages: OrderStage[];
  payments: Payment[];
  risk?: OrderRiskInfo;
  exchange_matches?: MaterialMatchGroup[];
}

export interface DigestAction {
  priority: number;
  category: string;
  severity: 'critical' | 'high' | 'medium';
  order_id?: number;
  listing_id?: number;
  target_tab: NavTab;
  title_en: string;
  title_uz: string;
  title_ru?: string;
  detail_en: string;
  detail_uz: string;
  detail_ru?: string;
  cta_en: string;
  cta_uz: string;
  cta_ru?: string;
}

export interface DigestResponse {
  factory_id: number;
  factory_name: string;
  date: string;
  top_actions: DigestAction[];
  telegram_text_en: string;
  telegram_text_uz: string;
  telegram_text_ru?: string;
  kpis: {
    active_orders: number;
    high_risk_orders: number;
    medium_risk_orders: number;
    skill_gaps_count: number;
    overdue_receivables: number;
    inflow_30d: number;
    outflow_30d: number;
    exchange_matches_count: number;
  };
}

export interface SkillRow {
  skill: string;
  skill_label_en: string;
  skill_label_uz: string;
  skill_label_ru?: string;
  workers_count: number;
  supply_hours: number;
  demand_hours: number;
  shortfall_hours: number;
  utilization_pct: number;
  is_gap: boolean;
  is_idle_opportunity: boolean;
  idle_hours: number;
  affected_orders: {
    order_id: number;
    order_number: string;
    product_name: string;
    stage_name: string;
    stage_name_uz: string;
    hours: number;
  }[];
}

export interface SkillGapResponse {
  factory_id: number;
  weeks: number;
  total_workers: number;
  weekly_forecast: {
    week_index: number;
    week_label: string;
    start_date: string;
    end_date: string;
    skills: SkillRow[];
  }[];
  flagged_gaps: (SkillRow & { week_index: number; week_label: string })[];
}

export interface CashResponse {
  factory_id: number;
  summary: {
    inflow_30d: number;
    outflow_30d: number;
    net_30d: number;
    overdue_receivables: number;
    cash_tied_up: number;
  };
  overdue_invoices: {
    payment_id: number;
    order_id: number;
    order_number: string;
    client_name: string;
    amount: number;
    due_date: string;
    days_overdue: number;
  }[];
  cashflow_30d_chart: {
    label: string;
    label_uz: string;
    label_ru?: string;
    inflow: number;
    outflow: number;
  }[];
  orders: {
    order_id: number;
    order_number: string;
    client_name: string;
    product_name: string;
    status: string;
    deadline: string;
    revenue: number;
    material_cost: number;
    labor_cost: number;
    estimated_cost: number;
    margin: number;
    margin_pct: number;
    paid_amount: number;
    overdue_amount: number;
    payment_status: 'paid' | 'overdue' | 'partial' | 'unpaid';
  }[];
  ai_summary: { en: string; uz: string; ru?: string };
  source: string;
}

export interface AdvisorRecommendation {
  code: string;
  title_en: string;
  title_uz: string;
  title_ru?: string;
  category: string;
  fit_score: number;
  assumed_margin_pct: string;
  demand_trend_en: string;
  demand_trend_uz: string;
  demand_trend_ru?: string;
  target_markets: string[];
  required_inputs_en: string;
  required_inputs_uz: string;
  required_inputs_ru?: string;
  value_chain_note_en: string;
  value_chain_note_uz: string;
  value_chain_note_ru?: string;
  rationale_en: string;
  rationale_uz: string;
  rationale_ru?: string;
}

export interface AdvisorResponse {
  data_as_of: string;
  disclaimer_en: string;
  disclaimer_uz: string;
  disclaimer_ru?: string;
  uzbekistan_export_macro: {
    category: string;
    category_uz: string;
    category_ru?: string;
    export_share_pct: number;
    yoy_growth_pct: number;
    assumed_margin_range: string;
  }[];
  profile_used: Record<string, unknown>;
  recommendations: AdvisorRecommendation[];
  source: string;
}

export interface Listing {
  id: number;
  factory: number;
  factory_name: string;
  factory_region: string;
  kind: 'material' | 'remnant' | 'capacity';
  item_name: string;
  color: string;
  grade: string;
  qty: number;
  unit: string;
  price: number;
  currency: string;
  location: string;
  distance_km: number;
  latitude: number;
  longitude: number;
  photos: string[];
  description: string;
  status: 'open' | 'reserved' | 'closed';
  created_at: string;
  requests: {
    id: number;
    requester_factory_name: string;
    qty: number;
    message: string;
    status: string;
    created_at: string;
  }[];
}

export interface MaterialMatchCandidate {
  listing_id: number;
  seller_factory: string;
  seller_region: string;
  kind: string;
  item_name: string;
  color: string;
  grade: string;
  available_qty: number;
  recommended_qty: number;
  unit: string;
  unit_price: number;
  estimated_cost: number;
  distance_km: number;
  location: string;
  covers_full_shortage: boolean;
  match_score: number;
  reason_en: string;
  reason_uz: string;
  reason_ru?: string;
}

export interface MaterialMatchGroup {
  order_id: number;
  order_number: string;
  product_name: string;
  deadline: string;
  shortage: MaterialShortage;
  candidates: MaterialMatchCandidate[];
}

export interface ExchangeMatchesResponse {
  factory_id: number;
  order_filter: number | null;
  material_matches: MaterialMatchGroup[];
  idle_capacity_suggestions: {
    skill: string;
    skill_label_en: string;
    skill_label_uz: string;
    skill_label_ru?: string;
    utilization_pct: number;
    idle_hours: number;
    recommended_post_hours: number;
    suggested_hourly_rate: number;
    potential_revenue_usd: number;
    pitch_en: string;
    pitch_uz: string;
    pitch_ru?: string;
  }[];
}

export type DealStage = 'lead' | 'sample_sent' | 'negotiation' | 'contract' | 'won' | 'lost';

export interface CrmDeal {
  id: number;
  factory: number;
  client: number | null;
  client_name?: string;
  product: number | null;
  product_name?: string;
  product_name_uz?: string;
  converted_order: number | null;
  converted_order_number?: string;
  title: string;
  buyer_company: string;
  buyer_country: string;
  contact_person: string;
  contact_email: string;
  stage: DealStage;
  priority: 'high' | 'medium' | 'low';
  estimated_qty: number;
  estimated_value_usd: number;
  probability_pct: number;
  expected_close_date: string;
  next_action: string;
  notes_html: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export type AppointmentKind =
  | 'buyer_call'
  | 'factory_audit'
  | 'sample_review'
  | 'shipment'
  | 'production_milestone';

export interface Appointment {
  id: number;
  factory: number;
  client: number | null;
  client_name?: string;
  deal: number | null;
  deal_title?: string;
  order: number | null;
  order_number?: string;
  title: string;
  kind: AppointmentKind;
  start_time: string;
  end_time: string;
  location: string;
  attendees: string;
  notes_html: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  created_at: string;
}
