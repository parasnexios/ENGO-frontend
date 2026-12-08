import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import { donorModel } from '../model'
import donorHelper from './DonorHelper'

class DonorController {
  async getDonors(req: CustomRequest, res: CustomResponse) {
    try {
      const page = Math.max(1, Number(req.query.page) || 1)
      const limit = Math.max(1, Number(req.query.limit) || 10)
      const offset = (page - 1) * limit

      const condition = donorHelper.buildFilterCondition(req.query)

      const sortField = (req.query.sortField as string) || 'created_at'
      const sortOrder = ((req.query.sortOrder as string) || 'DESC').toUpperCase()

      const result = await donorModel.findAndCountAll({
        condition,
        other: {
          limit,
          offset,
          order: [[sortField, sortOrder]]
        }
      })

      return createResponse(res, STATUS_CODES.OK, 'Donors fetched successfully.', {
        total: result.count,
        page,
        limit,
        totalPages: Math.ceil(result.count / limit),
        donors: result.rows
      })
    } catch (error: any) {
      logger.error(__filename, 'getDonors', '', 'Error fetching donors', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch donors.')
    }
  }

  async getDonorById(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      const donor = await donorModel.findOne({ condition: { donor_id: id, is_active: true } })
      if (!donor) {
        return createResponse(res, STATUS_CODES.NOT_FOUND, 'Donor not found.')
      }
      return createResponse(res, STATUS_CODES.OK, 'Donor fetched successfully.', donor)
    } catch (error: any) {
      logger.error(__filename, 'getDonorById', '', 'Error fetching donor details', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch donor details.')
    }
  }

  async createDonor(req: CustomRequest, res: CustomResponse) {
    try {
      const { name, mobile, mobile_2, company_name, email, address, city, area, pincode, dob, anniversary_date, category_id, profession, notes } = req.body

      const duplicateName = await donorHelper.findDuplicateByName(name)
      if (duplicateName) {
        return createResponse(
          res,
          STATUS_CODES.CONFLICT,
          `Donor with name "${duplicateName.name}" already exists (Mobile: ${duplicateName.mobile}).`
        )
      }

      const duplicateMobile = await donorHelper.findDuplicateByMobile(mobile)
      if (duplicateMobile) {
        return createResponse(
          res,
          STATUS_CODES.CONFLICT,
          `Donor with mobile number "${mobile.trim()}" already exists (${duplicateMobile.name}).`
        )
      }

      if (mobile_2 && String(mobile_2).trim()) {
        const duplicateMobile2 = await donorHelper.findDuplicateByMobile(String(mobile_2))
        if (duplicateMobile2) {
          return createResponse(
            res,
            STATUS_CODES.CONFLICT,
            `Donor with extra mobile number "${String(mobile_2).trim()}" already exists (${duplicateMobile2.name}).`
          )
        }
      }

      const donor = await donorModel.addOne({
        name: donorHelper.toTitleCase(name),
        mobile: mobile.trim(),
        mobile_2: mobile_2 ? String(mobile_2).trim() : null,
        company_name: company_name ? String(company_name).trim() : null,
        email: email ? email.trim() : null,
        address: address ? address.trim() : null,
        city: city ? city.trim() : null,
        area: area ? area.trim() : null,
        pincode: pincode ? pincode.trim() : null,
        dob: dob || null,
        anniversary_date: anniversary_date || null,
        category_id: category_id ? Number(category_id) : null,
        profession: profession ? profession.trim() : null,
        notes: notes ? notes.trim() : null,
        is_active: true
      })

      return createResponse(res, STATUS_CODES.CREATED, 'Donor added successfully.', donor)
    } catch (error: any) {
      logger.error(__filename, 'createDonor', '', 'Error creating donor', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to create donor.')
    }
  }

  async updateDonor(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      const existing = await donorModel.findOne({ condition: { donor_id: id } })
      if (!existing) {
        return createResponse(res, STATUS_CODES.NOT_FOUND, 'Donor not found.')
      }

      const { name, mobile, mobile_2, company_name, email, address, city, area, pincode, dob, anniversary_date, category_id, profession, notes, is_active } = req.body

      if (name) {
        const duplicateName = await donorHelper.findDuplicateByName(name, Number(id))
        if (duplicateName) {
          return createResponse(
            res,
            STATUS_CODES.CONFLICT,
            `Another donor with name "${duplicateName.name}" already exists (Mobile: ${duplicateName.mobile}).`
          )
        }
      }

      if (mobile) {
        const duplicate = await donorHelper.findDuplicateByMobile(mobile, Number(id))
        if (duplicate) {
          return createResponse(
            res,
            STATUS_CODES.CONFLICT,
            `Another donor with mobile number "${mobile.trim()}" already exists (${duplicate.name}).`
          )
        }
      }

      if (mobile_2 && String(mobile_2).trim()) {
        const duplicate2 = await donorHelper.findDuplicateByMobile(String(mobile_2), Number(id))
        if (duplicate2) {
          return createResponse(
            res,
            STATUS_CODES.CONFLICT,
            `Another donor with extra mobile number "${String(mobile_2).trim()}" already exists (${duplicate2.name}).`
          )
        }
      }

      await donorModel.update(
        {
          ...(name && { name: donorHelper.toTitleCase(name) }),
          ...(mobile && { mobile: mobile.trim() }),
          ...(mobile_2 !== undefined && { mobile_2: mobile_2 ? String(mobile_2).trim() : null }),
          ...(company_name !== undefined && { company_name: company_name ? String(company_name).trim() : null }),
          ...(email !== undefined && { email: email ? email.trim() : null }),
          ...(address !== undefined && { address: address ? address.trim() : null }),
          ...(city !== undefined && { city: city ? city.trim() : null }),
          ...(area !== undefined && { area: area ? area.trim() : null }),
          ...(pincode !== undefined && { pincode: pincode ? pincode.trim() : null }),
          ...(dob !== undefined && { dob: dob || null }),
          ...(anniversary_date !== undefined && { anniversary_date: anniversary_date || null }),
          ...(category_id !== undefined && { category_id: category_id ? Number(category_id) : null }),
          ...(profession !== undefined && { profession: profession ? profession.trim() : null }),
          ...(notes !== undefined && { notes: notes ? notes.trim() : null }),
          ...(is_active !== undefined && { is_active })
        },
        { donor_id: id }
      )

      return createResponse(res, STATUS_CODES.OK, 'Donor updated successfully.')
    } catch (error: any) {
      logger.error(__filename, 'updateDonor', '', 'Error updating donor', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to update donor.')
    }
  }

  async deleteDonor(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      await donorModel.delete({ donor_id: id })
      return createResponse(res, STATUS_CODES.OK, 'Donor deleted successfully.')
    } catch (error: any) {
      logger.error(__filename, 'deleteDonor', '', 'Error deleting donor', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to delete donor.')
    }
  }

  async getDonorAreasAndCities(req: CustomRequest, res: CustomResponse) {
    try {
      const donors = await donorModel.findAndCountAll({
        condition: { is_active: true },
        other: { attributes: ['city', 'area'], raw: true },
        count: false
      })

      const cities = Array.from(new Set(donors.rows.map((d: any) => d.city).filter(Boolean)))
      const areas = Array.from(new Set(donors.rows.map((d: any) => d.area).filter(Boolean)))

      return createResponse(res, STATUS_CODES.OK, 'Distinct cities and areas fetched successfully.', { cities, areas })
    } catch (error: any) {
      logger.error(__filename, 'getDonorAreasAndCities', '', 'Error fetching areas and cities', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch areas and cities.')
    }
  }
}

export default new DonorController()
