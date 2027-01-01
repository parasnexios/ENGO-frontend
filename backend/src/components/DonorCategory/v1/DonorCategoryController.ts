import STATUS_CODES from 'http-status-codes'
import { Op } from 'sequelize'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import { donorCategoryModel } from '../model'
import { donorModel } from '../../Donor/model'
import donorCategoryHelper from './DonorCategoryHelper'

class DonorCategoryController {
  async getCategories(req: CustomRequest, res: CustomResponse) {
    try {
      await donorCategoryHelper.initDefaultCategories()
      const search = (req.query.search as string) || ''
      const condition: any = { is_active: true }
      donorCategoryHelper.filters(condition, search)

      const categories = await donorCategoryModel.findAndCountAll({
        condition,
        other: { order: [['name', 'ASC']], raw: true },
        count: false
      })

      return createResponse(res, STATUS_CODES.OK, 'Donor categories fetched successfully.', categories.rows)
    } catch (error: any) {
      logger.error(__filename, 'getCategories', '', 'Error fetching donor categories', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch donor categories.')
    }
  }

  async createCategory(req: CustomRequest, res: CustomResponse) {
    try {
      const { name, description } = req.body
      const existing = await donorCategoryModel.findOne({ condition: { name: name.trim() } })
      if (existing) {
        return createResponse(res, STATUS_CODES.CONFLICT, 'Category already exists.')
      }

      const newCategory = await donorCategoryModel.addOne({
        name: name.trim(),
        description: description ? description.trim() : null,
        is_active: true
      })

      return createResponse(res, STATUS_CODES.CREATED, 'Donor category created successfully.', newCategory)
    } catch (error: any) {
      logger.error(__filename, 'createCategory', '', 'Error creating donor category', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to create donor category.')
    }
  }

  async updateCategory(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      const { name, description, is_active } = req.body

      const existing = await donorCategoryModel.findOne({ condition: { category_id: id } })
      if (!existing) {
        return createResponse(res, STATUS_CODES.NOT_FOUND, 'Donor category not found.')
      }

      if (name && name.trim()) {
        const duplicate = await donorCategoryModel.findOne({
          condition: {
            category_id: { [Op.ne]: Number(id) },
            name: { [Op.iLike]: name.trim() }
          }
        })
        if (duplicate) {
          return createResponse(res, STATUS_CODES.CONFLICT, 'Category name already exists.')
        }
      }

      await donorCategoryModel.update(
        {
          ...(name && { name: name.trim() }),
          ...(description !== undefined && { description }),
          ...(is_active !== undefined && { is_active })
        },
        { category_id: id }
      )

      return createResponse(res, STATUS_CODES.OK, 'Donor category updated successfully.')
    } catch (error: any) {
      logger.error(__filename, 'updateCategory', '', 'Error updating donor category', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to update donor category.')
    }
  }

  async deleteCategory(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      const categoryId = Number(id)
      const existing = await donorCategoryModel.findOne({ condition: { category_id: categoryId } })
      if (!existing) {
        return createResponse(res, STATUS_CODES.NOT_FOUND, 'Donor category not found.')
      }

      const donorCount = await donorModel.count({
        condition: { category_id: categoryId, is_active: true }
      })
      if (donorCount > 0) {
        return createResponse(
          res,
          STATUS_CODES.CONFLICT,
          `Cannot delete category "${existing.name}" because ${donorCount} donor record(s) are assigned to it.`
        )
      }

      await donorCategoryModel.delete({ category_id: categoryId })
      return createResponse(res, STATUS_CODES.OK, 'Donor category deleted successfully.')
    } catch (error: any) {
      logger.error(__filename, 'deleteCategory', '', 'Error deleting donor category', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to delete donor category.')
    }
  }
}

export default new DonorCategoryController()
