import { useMemo, useState } from 'react'

import { SubmitHandler, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  FiExternalLink as ExternalLink,
  FiSend as Send,
  FiSettings as Settings,
} from 'react-icons/fi'
import {
  IoCheckmarkCircle as CheckCircle2,
  IoLogoWhatsapp as MessageCircle,
  IoSparkles as Sparkles,
} from 'react-icons/io5'
import { LuRefreshCw as RefreshCw } from 'react-icons/lu'
import { useMutation, useQuery } from 'react-query'
import { toast } from 'sonner'

import { sendWtsTestMessage } from '@/api/admin'
import { ApiError, handleApiError } from '@/api/errors/apiError'
import { getListWhatsappTemplates } from '@/api/whatsappTemplate'
import MetaEmbeddedSignupModal from '@/components/Modals/MetaEmbeddedSignupModal'
import PhoneNumberInput from '@/components/PhoneNumberInput/PhoneNumberInput'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card'
import Form, {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '@/components/ui/Form'
import { Input } from '@/components/ui/Inputs/Input'
import ModalDialog from '@/components/ui/ModalDialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { TextArea } from '@/components/ui/TextArea'
import { STALE_TIME } from '@/constants/common'
import { QUERY_KEY } from '@/constants/queryKey'
import useMetaEmbeddedSignup from '@/hooks/useMetaEmbeddedSignup'
import useSchoolData from '@/hooks/useSchoolData'
import { WhatsappMessageType } from '@/types/whatsappMessage'
import { WhatsappTemplateStatus } from '@/types/whatsappTemplate'

interface IWhatsappSettingModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab?: 'settings' | 'test' | 'profile'
}

const getCheckpointBadgeVariant = (
  status: string
): 'success' | 'warning' | 'destructive' => {
  if (status === 'completed') return 'success'
  if (status === 'in_progress') return 'warning'
  return 'destructive'
}

export const WhatsappSettingModal = ({
  open,
  onOpenChange,
  initialTab = 'settings',
}: IWhatsappSettingModalProps): JSX.Element => {
  const { t } = useTranslation()
  const { schoolData } = useSchoolData()
  const currentInstitutionId = schoolData.currentSchool?.id || 0

  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'settings' | 'test' | 'profile'>(
    initialTab
  )

  const {
    useGetEmbeddedSignup,
    useGetCoexistenceSyncStatus,
    useTriggerCoexistenceSync,
    useGetWhatsAppProfile,
    useUpdateWhatsAppProfile,
  } = useMetaEmbeddedSignup()

  const signupQuery = useGetEmbeddedSignup()
  const syncStatusQuery = useGetCoexistenceSyncStatus()
  const triggerSyncMutation = useTriggerCoexistenceSync()
  const profileQuery = useGetWhatsAppProfile()
  const updateProfileMutation = useUpdateWhatsAppProfile()

  const signup = signupQuery.data
  const isConnected =
    signup?.status?.toLowerCase() === 'connected' ||
    signup?.status?.toLowerCase() === 'completed'

  const { data: whatsappTemplates } = useQuery({
    queryKey: [
      QUERY_KEY.whatsappTemplate.whatsappTemplatesKey,
      currentInstitutionId,
    ],
    queryFn: () => getListWhatsappTemplates(currentInstitutionId),
    staleTime: STALE_TIME,
    enabled: !!currentInstitutionId && open,
  })

  const testForm = useForm<WhatsappMessageType>({
    defaultValues: {
      siteId: 0,
      institutionId: currentInstitutionId,
      studentPhone: '',
      templateId: '',
      variables: {},
    },
  })

  const profileForm = useForm({
    values: {
      about: profileQuery.data?.about || '',
      address: profileQuery.data?.address || '',
      description: profileQuery.data?.description || '',
      email: profileQuery.data?.email || '',
      websites: (profileQuery.data?.websites || []).join(', '),
      vertical: profileQuery.data?.vertical || '',
    },
  })

  const {
    mutateAsync: mutateSendTestMessage,
    isLoading: isLoadingSendTestMessage,
  } = useMutation({
    mutationFn: (data: WhatsappMessageType) => sendWtsTestMessage(data),
    onSuccess: () => {
      toast.success(
        t(
          'setting:whatsappSetting.sendTestMsgSuccess',
          'Test message sent successfully!'
        )
      )
    },
    onError: (error: ApiError) => {
      handleApiError({ error, t })
    },
  })

  const sendTestMessage: SubmitHandler<WhatsappMessageType> = async data => {
    await mutateSendTestMessage({
      ...data,
      institutionId: currentInstitutionId,
    })
  }

  const handleUpdateProfile = async (values: any) => {
    const websites = values.websites
      ? values.websites
          .split(',')
          .map((w: string) => w.trim())
          .filter(Boolean)
      : []
    await updateProfileMutation.mutateAsync({
      about: values.about,
      address: values.address,
      description: values.description,
      email: values.email,
      websites,
      vertical: values.vertical,
    })
  }

  const selectedTemplateId = testForm.watch('templateId')
  const selectedTemplate = useMemo(() => {
    return whatsappTemplates?.content?.find(
      tmpl => tmpl.id === +selectedTemplateId
    )
  }, [selectedTemplateId, whatsappTemplates?.content])

  return (
    <>
      <ModalDialog
        open={open}
        onOpenChange={onOpenChange}
        title="WhatsApp Business Settings"
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="py-2 space-y-4">
          <Tabs value={activeTab} onValueChange={v => setActiveTab(v as any)}>
            <TabsList className="mb-4 w-full grid grid-cols-3">
              <TabsTrigger
                value="settings"
                className="flex items-center gap-1.5 text-xs"
              >
                <Settings className="w-3.5 h-3.5" />
                Connection
              </TabsTrigger>
              <TabsTrigger
                value="test"
                className="flex items-center gap-1.5 text-xs"
              >
                <Send className="w-3.5 h-3.5" />
                Send Test
              </TabsTrigger>
              <TabsTrigger
                value="profile"
                className="flex items-center gap-1.5 text-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Profile
              </TabsTrigger>
            </TabsList>

            <TabsContent value="settings" className="space-y-4">
              <Card className="border border-gray-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <MessageCircle className="h-5 w-5 text-emerald-600" />
                        Meta WhatsApp Business Cloud API
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        Official Meta integration with phone coexistence
                        support.
                      </CardDescription>
                    </div>
                    <Badge
                      variant={isConnected ? 'success' : 'warning'}
                      className="text-xs px-2 py-0.5"
                    >
                      {isConnected ? 'Connected' : 'Not Connected'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 pt-0">
                  {isConnected ? (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
                        <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          WhatsApp Business Account Active
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                          <div className="p-2.5 bg-white rounded-lg border">
                            <span className="text-gray-500 block mb-0.5 text-[11px]">
                              Display Phone Number
                            </span>
                            <span className="font-semibold text-gray-900">
                              {signup?.displayPhoneNumber ||
                                schoolData.currentSchool?.phone ||
                                '-'}
                            </span>
                          </div>
                          <div className="p-2.5 bg-white rounded-lg border">
                            <span className="text-gray-500 block mb-0.5 text-[11px]">
                              WABA ID
                            </span>
                            <span className="font-mono text-gray-900 truncate block">
                              {signup?.wabaId || '-'}
                            </span>
                          </div>
                          <div className="p-2.5 bg-white rounded-lg border">
                            <span className="text-gray-500 block mb-0.5 text-[11px]">
                              Phone Number ID
                            </span>
                            <span className="font-mono text-gray-900 truncate block">
                              {signup?.phoneNumberId || '-'}
                            </span>
                          </div>
                          <div className="p-2.5 bg-white rounded-lg border">
                            <span className="text-gray-500 block mb-0.5 text-[11px]">
                              Coexistence Mode
                            </span>
                            <span className="text-xs font-medium">
                              {signup?.isCoexistence ? (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  Active (App Coexistence)
                                </Badge>
                              ) : (
                                'Standard Cloud API'
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      {signup?.isCoexistence && (
                        <div className="rounded-xl border p-3 bg-gray-50/80 space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-semibold text-xs text-gray-900">
                                Coexistence Sync Checkpoints
                              </h4>
                              <p className="text-[11px] text-gray-500">
                                Synchronize contact and message history between
                                phone and Cloud API.
                              </p>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs h-7 px-2"
                              loading={triggerSyncMutation.isLoading}
                              onClick={() => triggerSyncMutation.mutate()}
                            >
                              <RefreshCw className="mr-1.5 h-3 w-3" />
                              Sync
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                            {syncStatusQuery.data?.checkpoints?.map(
                              checkpoint => (
                                <div
                                  key={checkpoint.id}
                                  className="p-2 bg-white rounded-lg border space-y-0.5"
                                >
                                  <div className="flex justify-between items-center">
                                    <span className="font-medium text-[11px] capitalize">
                                      {checkpoint.syncType.replace(/_/g, ' ')}
                                    </span>
                                    <Badge
                                      variant={getCheckpointBadgeVariant(
                                        checkpoint.status
                                      )}
                                      className="text-[9px] px-1 py-0"
                                    >
                                      {checkpoint.status}
                                    </Badge>
                                  </div>
                                  <span className="text-gray-500 block text-[10px]">
                                    Items: {checkpoint.processedItems}
                                  </span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-6 text-center space-y-3">
                      <div className="mx-auto w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-semibold text-sm text-gray-900">
                          Connect your WhatsApp Business Account
                        </h3>
                        <p className="text-xs text-gray-500 max-w-sm mx-auto">
                          Automate WhatsApp notifications for attendance,
                          invoices, and enrollments using Meta Cloud API.
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex justify-between items-center border-t pt-3 pb-0">
                  <Button
                    size="sm"
                    variant={isConnected ? 'outline' : 'default'}
                    onClick={() => setIsSignupModalOpen(true)}
                  >
                    <MessageCircle className="mr-1.5 h-4 w-4" />
                    {isConnected
                      ? 'Reconnect / Manage Meta Account'
                      : 'Connect WhatsApp Business'}
                  </Button>
                  <a
                    href="https://business.facebook.com/wa/manage/home"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary flex items-center gap-1 hover:underline"
                  >
                    Meta WhatsApp Manager <ExternalLink className="h-3 w-3" />
                  </a>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="test">
              <Card className="border border-gray-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Send WhatsApp Test Message
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Verify your Meta WhatsApp Cloud API credentials by sending a
                    test message.
                  </CardDescription>
                </CardHeader>
                <Form {...testForm}>
                  <form onSubmit={testForm.handleSubmit(sendTestMessage)}>
                    <CardContent className="space-y-3 pt-0">
                      <FormField
                        name="studentPhone"
                        control={testForm.control}
                        render={({ field }) => (
                          <FormItem className="w-full">
                            <FormLabel className="font-semibold text-xs">
                              Recipient Phone Number
                            </FormLabel>
                            <FormControl>
                              <PhoneNumberInput
                                country="hk"
                                value={field.value}
                                onChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        name="templateId"
                        control={testForm.control}
                        render={({ field }) => (
                          <FormItem className="w-full">
                            <FormLabel className="font-semibold text-xs">
                              Select WhatsApp Template
                            </FormLabel>
                            <FormControl>
                              <Select {...field} onValueChange={field.onChange}>
                                <SelectTrigger className="w-full text-xs">
                                  <SelectValue placeholder="Choose an approved template" />
                                </SelectTrigger>
                                <SelectContent>
                                  {whatsappTemplates?.content?.map(item => (
                                    <SelectItem
                                      key={item.id}
                                      value={item.id?.toString() || ''}
                                      className="text-xs"
                                    >
                                      <Badge
                                        variant={
                                          item.status ===
                                          WhatsappTemplateStatus.APPROVED
                                            ? 'success'
                                            : 'warning'
                                        }
                                        className="mr-2 text-[10px]"
                                      >
                                        {item.status}
                                      </Badge>
                                      {t(item.name)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      {selectedTemplate &&
                        selectedTemplate.variables &&
                        Object.keys(selectedTemplate.variables).length > 0 && (
                          <div className="space-y-2 pt-2 border-t">
                            <h4 className="font-semibold text-xs text-gray-700">
                              Template Variables
                            </h4>
                            {Object.keys(selectedTemplate.variables).map(
                              key => (
                                <FormField
                                  key={key}
                                  name={`variables.${key}`}
                                  control={testForm.control}
                                  render={({ field }) => (
                                    <FormItem className="flex items-center gap-3">
                                      <FormLabel className="w-40 font-medium text-xs text-gray-600">
                                        {`{{${key}}}`}
                                      </FormLabel>
                                      <FormControl>
                                        <Input
                                          {...field}
                                          placeholder={`Value for ${key}`}
                                          className="text-xs h-8"
                                        />
                                      </FormControl>
                                    </FormItem>
                                  )}
                                />
                              )
                            )}
                          </div>
                        )}
                    </CardContent>
                    <CardFooter className="border-t pt-3 pb-0 flex justify-end">
                      <Button
                        type="submit"
                        size="sm"
                        loading={isLoadingSendTestMessage}
                        disabled={!selectedTemplate || isLoadingSendTestMessage}
                      >
                        <Send className="mr-1.5 h-3.5 w-3.5" />
                        Send Test Message
                      </Button>
                    </CardFooter>
                  </form>
                </Form>
              </Card>
            </TabsContent>

            <TabsContent value="profile">
              <Card className="border border-gray-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    WhatsApp Business Profile
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Configure your public profile shown to WhatsApp users.
                  </CardDescription>
                </CardHeader>
                <form onSubmit={profileForm.handleSubmit(handleUpdateProfile)}>
                  <CardContent className="space-y-3 pt-0">
                    <div className="space-y-1">
                      <FormLabel className="text-xs font-semibold">
                        About / Tagline
                      </FormLabel>
                      <Input
                        {...profileForm.register('about')}
                        placeholder="e.g. Empowering students with quality education"
                        className="text-xs h-8"
                      />
                    </div>
                    <div className="space-y-1">
                      <FormLabel className="text-xs font-semibold">
                        Address
                      </FormLabel>
                      <Input
                        {...profileForm.register('address')}
                        placeholder="e.g. 123 Education Way, Hong Kong"
                        className="text-xs h-8"
                      />
                    </div>
                    <div className="space-y-1">
                      <FormLabel className="text-xs font-semibold">
                        Description
                      </FormLabel>
                      <TextArea
                        {...profileForm.register('description')}
                        rows={3}
                        placeholder="Detailed business description..."
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <FormLabel className="text-xs font-semibold">
                        Email
                      </FormLabel>
                      <Input
                        {...profileForm.register('email')}
                        type="email"
                        placeholder="contact@school.com"
                        className="text-xs h-8"
                      />
                    </div>
                    <div className="space-y-1">
                      <FormLabel className="text-xs font-semibold">
                        Websites (comma separated)
                      </FormLabel>
                      <Input
                        {...profileForm.register('websites')}
                        placeholder="https://example.com, https://portal.example.com"
                        className="text-xs h-8"
                      />
                    </div>
                  </CardContent>
                  <CardFooter className="border-t pt-3 pb-0 flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      loading={updateProfileMutation.isLoading}
                      disabled={updateProfileMutation.isLoading}
                    >
                      Save Profile
                    </Button>
                  </CardFooter>
                </form>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </ModalDialog>

      <MetaEmbeddedSignupModal
        open={isSignupModalOpen}
        onOpenChange={setIsSignupModalOpen}
      />
    </>
  )
}

export default WhatsappSettingModal
