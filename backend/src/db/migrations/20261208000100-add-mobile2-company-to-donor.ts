'use strict'
import { QueryInterface, DataTypes } from 'sequelize'

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableInfo = await queryInterface.describeTable('donor')
    if (!tableInfo.mobile_2) {
      await queryInterface.addColumn('donor', 'mobile_2', {
        type: DataTypes.STRING,
        allowNull: true
      })
    }
    if (!tableInfo.company_name) {
      await queryInterface.addColumn('donor', 'company_name', {
        type: DataTypes.STRING,
        allowNull: true
      })
    }
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn('donor', 'mobile_2')
    await queryInterface.removeColumn('donor', 'company_name')
  }
}
