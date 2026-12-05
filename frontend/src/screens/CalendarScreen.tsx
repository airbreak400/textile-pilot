import { useMemo, useState } from 'react';
import { type EventClickArg, type EventDropArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addHours, format } from 'date-fns';
import { Calendar as CalendarIcon, CheckCircle2, MapPin, Plus, Trash2, Users } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import { RichTextEditor } from '../components/editor/RichTextEditor';
import { SpotlightCard } from '../components/ui/magic';
import {
  Badge,
  Button,
  Input,
  ModalDialog,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { t } from '../i18n';
import { formatDateTimeLabel } from '../lib/utils';
import type { Appointment, AppointmentKind } from '../types';

const KIND_COLOR: Record<AppointmentKind, string> = {
  buyer_call: '#4F46E5',
  sample_review: '#0EA5E9',
  factory_audit: '#D97706',
  shipment: '#10B981',
  production_milestone: '#7C3AED',
};

const appointmentSchema = z.object({
  title: z.string().min(3, 'Enter event title'),
  kind: z.enum([
    'buyer_call',
    'factory_audit',
    'sample_review',
    'shipment',
    'production_milestone',
  ]),
  start_time: z.string().min(10),
  end_time: z.string().min(10),
  location: z.string().min(2),
  attendees: z.string().optional(),
  notes_html: z.string().optional(),
});
type AppointmentFormValues = z.infer<typeof appointmentSchema>;

export function CalendarScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang } = useAppPreferences();

  const [showCreate, setShowCreate] = useState(false);
  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null);

  const appointmentsQuery = useQuery({
    queryKey: ['appointments'],
    queryFn: api.getAppointments,
  });

  const ordersQuery = useQuery({
    queryKey: ['orders', 'calendar'],
    queryFn: () => api.getOrders(),
  });

  const nowDefault = format(new Date(), "yyyy-MM-dd'T'10:00");
  const endDefault = format(addHours(new Date(), 1), "yyyy-MM-dd'T'11:00");

  const { register, control, handleSubmit, setValue, reset } = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema) as any,
    defaultValues: {
      title: 'Buyer Fit & Lab-Dip Review Call',
      kind: 'sample_review',
      start_time: nowDefault,
      end_time: endDefault,
      location: 'Zoom Showroom #1',
      attendees: 'Export Merchandiser, Master Patternmaker',
      notes_html: '<p>Review GSM tolerance and collar rib recovery.</p>',
    },
  });

  const createMutation = useMutation({
    mutationFn: (vals: AppointmentFormValues) =>
      api.createAppointment({
        ...vals,
        start_time: new Date(vals.start_time).toISOString(),
        end_time: new Date(vals.end_time).toISOString(),
        status: 'scheduled',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      toast.success('Scheduled event on factory & buyer calendar');
      setShowCreate(false);
      reset();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Appointment> }) =>
      api.updateAppointment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      toast.success('Appointment updated');
      setSelectedApt(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteAppointment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      toast.success('Removed calendar event');
      setSelectedApt(null);
    },
  });

  const calendarEvents = useMemo(() => {
    const aptEvents = (appointmentsQuery.data || []).map((apt) => ({
      id: `apt-${apt.id}`,
      title: apt.title,
      start: apt.start_time,
      end: apt.end_time,
      backgroundColor: apt.status === 'completed' ? '#64748B' : KIND_COLOR[apt.kind] || '#4F46E5',
      editable: true,
      extendedProps: { type: 'appointment', apt },
    }));

    const orderDeadlineEvents = (ordersQuery.data || [])
      .filter((o) => o.status === 'new' || o.status === 'in_production')
      .map((o) => ({
        id: `ord-${o.id}`,
        title: `Deadline: ${o.order_number} (${o.client_name})`,
        start: o.deadline,
        allDay: true,
        backgroundColor: o.risk?.risk_level === 'high' ? '#E11D48' : '#059669',
        editable: false,
        extendedProps: { type: 'order', orderId: o.id },
      }));

    return [...aptEvents, ...orderDeadlineEvents];
  }, [appointmentsQuery.data, ordersQuery.data]);

  const handleDateClick = (arg: DateClickArg) => {
    const baseStart = arg.dateStr.includes('T')
      ? arg.dateStr.slice(0, 16)
      : `${arg.dateStr}T10:00`;
    const baseEnd = arg.dateStr.includes('T')
      ? arg.dateStr.slice(0, 16)
      : `${arg.dateStr}T11:00`;
    setValue('start_time', baseStart);
    setValue('end_time', baseEnd);
    setShowCreate(true);
  };

  const handleEventClick = (arg: EventClickArg) => {
    const props = arg.event.extendedProps;
    if (props.type === 'order' && props.orderId) {
      navigate(`/orders/${props.orderId}`);
      return;
    }
    if (props.type === 'appointment' && props.apt) {
      setSelectedApt(props.apt as Appointment);
    }
  };

  const handleEventDrop = (arg: EventDropArg) => {
    const props = arg.event.extendedProps;
    if (props.type === 'appointment' && props.apt && arg.event.start) {
      const startIso = arg.event.start.toISOString();
      const endIso = (arg.event.end || addHours(arg.event.start, 1)).toISOString();
      updateMutation.mutate({
        id: (props.apt as Appointment).id,
        data: { start_time: startIso, end_time: endIso },
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'navCalendar')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'calendarSubtitle')}
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowCreate(true)}>
          <Plus className="w-3.5 h-3.5" />
          {t(lang, 'scheduleAppointment')}
        </Button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <Badge variant="indigo">{t(lang, 'legendBuyerCalls')}</Badge>
        <Badge variant="amber">{t(lang, 'legendAudits')}</Badge>
        <Badge variant="emerald">{t(lang, 'legendShipments')}</Badge>
        <Badge variant="rose">{t(lang, 'legendAtRisk')}</Badge>
        <Badge variant="purple">{t(lang, 'legendMilestones')}</Badge>
      </div>

      {/* FullCalendar Surface */}
      <SpotlightCard className="p-4 sm:p-5">
        <FullCalendar
          key={lang}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
          initialView="dayGridMonth"
          locale={lang}
          buttonText={{
            today: t(lang, 'fcToday'),
            month: t(lang, 'fcMonth'),
            week: t(lang, 'fcWeek'),
            list: t(lang, 'fcList'),
          }}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,listWeek',
          }}
          events={calendarEvents}
          editable
          selectable
          dayMaxEvents={3}
          height={640}
          dateClick={handleDateClick}
          eventClick={handleEventClick}
          eventDrop={handleEventDrop}
        />
      </SpotlightCard>

      {/* Create Appointment Modal */}
      <ModalDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        title={t(lang, 'scheduleEventTitle')}
        description={t(lang, 'scheduleEventDesc')}
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'eventTitle')}</label>
            <Input {...register('title')} />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'eventCategory')}</label>
              <SelectField {...register('kind')}>
                <option value="buyer_call">{t(lang, 'aptBuyerCall')}</option>
                <option value="sample_review">{t(lang, 'aptSampleReview')}</option>
                <option value="factory_audit">{t(lang, 'aptFactoryAudit')}</option>
                <option value="shipment">{t(lang, 'aptShipment')}</option>
                <option value="production_milestone">{t(lang, 'aptProductionMilestone')}</option>
              </SelectField>
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'locationLink')}</label>
              <Input {...register('location')} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'startLabel')}</label>
              <Input type="datetime-local" {...register('start_time')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'endLabel')}</label>
              <Input type="datetime-local" {...register('end_time')} />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'attendees')}</label>
            <Input {...register('attendees')} />
          </div>
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'agendaNotes')}</label>
            <Controller
              name="notes_html"
              control={control}
              render={({ field }) => (
                <RichTextEditor value={field.value || ''} onChange={field.onChange} />
              )}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
              {t(lang, 'cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              <CalendarIcon className="w-3.5 h-3.5" />
              {t(lang, 'saveToCalendar')}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Appointment Detail Modal */}
      <ModalDialog
        open={Boolean(selectedApt)}
        onOpenChange={(o) => !o && setSelectedApt(null)}
        title={selectedApt?.title || t(lang, 'navCalendar')}
        description={selectedApt ? formatDateTimeLabel(selectedApt.start_time) : ''}
      >
        {selectedApt && (
          <div className="space-y-4 text-xs">
            <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <span>{selectedApt.location}</span>
              </div>
              {selectedApt.attendees && (
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{selectedApt.attendees}</span>
                </div>
              )}
            </div>

            {selectedApt.notes_html && (
              <div
                className="rich-html rounded-xl bg-slate-50 p-3 dark:bg-slate-900"
                dangerouslySetInnerHTML={{ __html: selectedApt.notes_html }}
              />
            )}

            <div className="flex items-center justify-between pt-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => deleteMutation.mutate(selectedApt.id)}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t(lang, 'delete')}
              </Button>
              <div className="flex gap-2">
                {selectedApt.order && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/orders/${selectedApt.order}`)}
                  >
                    {selectedApt.order_number}
                  </Button>
                )}
                {selectedApt.status !== 'completed' && (
                  <Button
                    variant="emerald"
                    size="sm"
                    onClick={() =>
                      updateMutation.mutate({
                        id: selectedApt.id,
                        data: { status: 'completed' },
                      })
                    }
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t(lang, 'markCompleted')}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
