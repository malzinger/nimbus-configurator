import { buildShareUrl } from '../config/url'
import { useT } from '../i18n/useT'
import { useSceneStore } from '../scene/sceneStore'
import { useConfigStore } from '../store/useConfigStore'
import { useUiStore } from '../store/useUiStore'
import { downloadBlob, renderSnapshot } from '../utils/snapshot'

export function Actions() {
  const { t } = useT()
  const config = useConfigStore((state) => state.config)
  const showToast = useUiStore((state) => state.showToast)
  const openAr = useUiStore((state) => state.openAr)

  const share = async () => {
    const url = buildShareUrl(config, window.location)
    try {
      if (typeof navigator.share === 'function' && /Mobi|Android/i.test(navigator.userAgent)) {
        await navigator.share({ title: 'Nimbus One', url })
        return
      }
      await navigator.clipboard.writeText(url)
      showToast(t('action.copied'))
    } catch {
      showToast(url)
    }
  }

  const save = async () => {
    const { gl, scene, camera } = useSceneStore.getState()
    if (!gl || !scene || !camera) return
    try {
      const blob = await renderSnapshot({ gl, scene, camera })
      downloadBlob(blob, `nimbus-one-${config.shell}-${config.finish}-${config.padColor}.png`)
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <div className="actions">
      <button type="button" className="btn btn--primary" onClick={() => showToast(t('cart.demo'))}>
        {t('action.addToCart')}
      </button>
      <div className="actions__row">
        <button type="button" className="btn" onClick={() => void share()}>
          {t('action.share')}
        </button>
        <button type="button" className="btn" onClick={() => void save()}>
          {t('action.download')}
        </button>
        <button type="button" className="btn" onClick={openAr}>
          {t('action.ar')}
        </button>
      </div>
    </div>
  )
}
