import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import { donorModel } from '../../Donor/model'
import donorHelper from '../../Donor/v1/DonorHelper'

class StickerController {
  async generateStickers(req: CustomRequest, res: CustomResponse) {
    try {
      const condition = donorHelper.buildFilterCondition(req.query)

      const donorsResult = await donorModel.findAndCountAll({
        condition,
        other: {
          order: [['name', 'ASC']],
          limit: Math.max(1, Number(req.query.limit) || 100)
        },
        count: false
      })

      const layout = (req.query.layout as string) || 'grid_8' // layout options: grid_2, grid_4, grid_8, grid_12, grid_21

      const stickers = donorsResult.rows.map((donor) => ({
        donor_id: donor.donor_id,
        name: donor.name,
        mobile: donor.mobile,
        profession: donor.profession || (donor.category ? donor.category.name : ''),
        category_name: donor.category ? donor.category.name : '',
        address: donor.address || '',
        area: donor.area || '',
        city: donor.city || '',
        pincode: donor.pincode || '',
        full_address: [donor.address, donor.area, donor.city, donor.pincode].filter(Boolean).join(', ')
      }))

      return createResponse(res, STATUS_CODES.OK, 'Printable sticker data generated successfully.', {
        total_stickers: stickers.length,
        layout,
        stickers
      })
    } catch (error: any) {
      logger.error(__filename, 'generateStickers', '', 'Error generating sticker labels', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to generate printable sticker labels.')
    }
  }
}

export default new StickerController()
