'use strict'
import { QueryInterface, DataTypes, Sequelize } from 'sequelize'

module.exports = {
  up: async (queryInterface: QueryInterface, Sequelize: Sequelize) => {
    await queryInterface.createTable('greeting_log', {
      greeting_id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      uuid: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4(),
        allowNull: false
      },
      donor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'donor',
          key: 'donor_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      type: {
        type: DataTypes.ENUM('BIRTHDAY', 'ANNIVERSARY'),
        allowNull: false
      },
      channel: {
        type: DataTypes.ENUM('WHATSAPP', 'SMS', 'EMAIL'),
        defaultValue: 'WHATSAPP'
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM('SENT', 'PENDING', 'FAILED'),
        defaultValue: 'SENT'
      },
      sent_date: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    })
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable('greeting_log')
  }
}
